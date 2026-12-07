-- Institut Islamique Al-Yusr — schéma initial (phase 1 : pré-lancement)
-- Parcours : prospect → qualification → évaluation → confirmation → cohorte → paiement → ouverture

create extension if not exists "pgcrypto";

-- Candidatures (pré-inscriptions) ------------------------------------------
create table public.candidatures (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  locale          text not null default 'fr' check (locale in ('fr','en','ar')),
  prenom          text not null,
  nom             text not null,
  genre           text not null check (genre in ('F','M')),
  whatsapp        text not null,
  email           text,
  pays            text not null,              -- code ISO 3166-1 alpha-2, ou 'OTHER'
  ville           text,
  zone_tarifaire  text not null check (zone_tarifaire in ('national','diaspora')),
  formations      text[] not null,            -- trio | coran_tajwid | lecture_arabe
  trio_modules    text[] not null default '{}', -- fiqh | sira | sciences_coran
  creneaux        text[] not null,            -- weekend_soir | semaine_soir | weekend_matin | flexible
  niveau_declare  text not null check (niveau_declare in ('grand_debutant','intermediaire','avance','ne_sait_pas')),
  message         text,
  consentement_whatsapp boolean not null default false,
  statut          text not null default 'nouveau'
                  check (statut in ('nouveau','qualifie','evalue','confirme','paye','desiste')),
  notes_internes  text
);
create index candidatures_statut_idx on public.candidatures (statut);
create index candidatures_formations_idx on public.candidatures using gin (formations);

-- Évaluations d'entrée -------------------------------------------------------
create table public.evaluations (
  id               uuid primary key default gen_random_uuid(),
  candidature_id   uuid not null references public.candidatures(id) on delete cascade,
  created_at       timestamptz not null default now(),
  audio_path       text,                      -- chemin dans le bucket « evaluations »
  sans_lecture     boolean not null default false,
  qcm_reponses     jsonb not null default '[]',
  qcm_score        int,
  qcm_total        int,
  -- Rempli par l'enseignant après écoute
  niveau_coran     text check (niveau_coran in ('grand_debutant','intermediaire','avance')),
  niveau_arabe     text check (niveau_arabe in ('grand_debutant','intermediaire','avance')),
  evaluateur       text,
  commentaire      text,
  evaluee_le       timestamptz
);
create index evaluations_candidature_idx on public.evaluations (candidature_id);

-- Cohortes (7 élèves confirmés pour ouvrir, 10 maximum) ------------------------
create table public.cohortes (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  nom           text not null,
  formation     text not null check (formation in ('trio','coran_tajwid','lecture_arabe')),
  module        text check (module in ('fiqh','sira','sciences_coran')),
  niveau        text check (niveau in ('grand_debutant','intermediaire','avance')),
  creneau       text not null,
  horaire       text,                         -- ex. « Samedi 20h-21h30 (GMT) »
  capacite      int not null default 10 check (capacite between 1 and 10),
  seuil_ouverture int not null default 7,
  enseignant    text,
  date_debut    date,
  statut        text not null default 'en_constitution'
                check (statut in ('en_constitution','ouverte','complete','terminee','annulee'))
);

create table public.cohorte_membres (
  cohorte_id     uuid not null references public.cohortes(id) on delete cascade,
  candidature_id uuid not null references public.candidatures(id) on delete cascade,
  ajoute_le      timestamptz not null default now(),
  primary key (cohorte_id, candidature_id)
);

-- Plafond de 10 élèves par cohorte, garanti en base
create or replace function public.check_capacite_cohorte() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.cohorte_membres where cohorte_id = new.cohorte_id)
     >= (select capacite from public.cohortes where id = new.cohorte_id) then
    raise exception 'Cohorte complète (capacité atteinte)';
  end if;
  return new;
end $$;
create trigger cohorte_capacite before insert on public.cohorte_membres
  for each row execute function public.check_capacite_cohorte();

-- Tarifs (FCFA, national / diaspora) --------------------------------------------
create table public.tarifs (
  formation     text not null check (formation in ('inscription','trio','coran_tajwid','lecture_arabe')),
  zone          text not null check (zone in ('national','diaspora')),
  montant       int,                          -- null = pas encore arrêté
  devise        text not null default 'XOF',
  periodicite   text not null default 'mensuel' check (periodicite in ('unique','mensuel')),
  primary key (formation, zone)
);
insert into public.tarifs (formation, zone, periodicite) values
  ('inscription','national','unique'), ('inscription','diaspora','unique'),
  ('trio','national','mensuel'),        ('trio','diaspora','mensuel'),
  ('coran_tajwid','national','mensuel'),('coran_tajwid','diaspora','mensuel'),
  ('lecture_arabe','national','mensuel'),('lecture_arabe','diaspora','mensuel');

-- Paiements (Wave, Orange Money, Free Money, carte via agrégateur) ---------------
create table public.paiements (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  candidature_id  uuid not null references public.candidatures(id) on delete restrict,
  objet           text not null,              -- ex. 'inscription', 'trio:2027-02'
  montant         int not null,
  devise          text not null default 'XOF',
  moyen           text check (moyen in ('wave','orange_money','free_money','carte','especes','virement')),
  fournisseur     text default 'paydunya',
  reference       text unique,
  statut          text not null default 'en_attente' check (statut in ('en_attente','reussi','echoue','rembourse'))
);

-- Sécurité : RLS activée partout, aucun accès anonyme.
-- L'application écrit côté serveur avec la clé service_role (qui contourne RLS).
alter table public.candidatures    enable row level security;
alter table public.evaluations     enable row level security;
alter table public.cohortes        enable row level security;
alter table public.cohorte_membres enable row level security;
alter table public.tarifs          enable row level security;
alter table public.paiements       enable row level security;

-- Stockage privé des enregistrements audio du test de niveau
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evaluations', 'evaluations', false, 4194304,
        array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/aac'])
on conflict (id) do nothing;
