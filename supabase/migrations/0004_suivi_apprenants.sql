-- Institut Islamique Al-Yusr — suivi des apprenants
-- Espace élève (accès par lien personnel), lien Meet des cohortes, séances et présences,
-- progression du programme, appréciations, devoirs et ressources.

-- Lien Meet fixe de chaque cohorte ----------------------------------------------
alter table public.cohortes add column if not exists meet_url text;

-- Accès de l'élève à son espace -------------------------------------------------
-- Seule l'empreinte SHA-256 du lien personnel est conservée : le lien lui-même n'est
-- affiché qu'une fois dans le back-office. En générer un nouveau désactive l'ancien.
alter table public.candidatures add column if not exists acces_hash text unique;
alter table public.candidatures add column if not exists acces_cree_le timestamptz;
alter table public.candidatures add column if not exists acces_vu_le timestamptz;

-- Bilan de l'enseignant pour un élève dans une cohorte (visible par l'élève)
alter table public.cohorte_membres add column if not exists appreciation text;
alter table public.cohorte_membres add column if not exists appreciation_par text;
alter table public.cohorte_membres add column if not exists appreciation_le timestamptz;

-- Séances et présences ------------------------------------------------------------
create table if not exists public.seances (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  cohorte_id   uuid not null references public.cohortes(id) on delete cascade,
  date_seance  date not null,
  sujet        text,
  cree_par     text
);
create index if not exists seances_cohorte_idx on public.seances (cohorte_id, date_seance desc);

create table if not exists public.presences (
  seance_id       uuid not null references public.seances(id) on delete cascade,
  candidature_id  uuid not null references public.candidatures(id) on delete cascade,
  statut          text not null check (statut in ('present','absent','excuse')),
  appreciation    text,            -- commentaire de l'enseignant sur la séance, visible par l'élève
  primary key (seance_id, candidature_id)
);

-- Progression du programme (étapes de la cohorte, cochées par l'enseignant) ------
create table if not exists public.etapes (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  cohorte_id   uuid not null references public.cohortes(id) on delete cascade,
  ordre        int not null default 0,
  titre        text not null,
  atteinte_le  date              -- null = pas encore atteinte
);
create index if not exists etapes_cohorte_idx on public.etapes (cohorte_id, ordre);

-- Devoirs et ressources -------------------------------------------------------------
create table if not exists public.ressources (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  cohorte_id    uuid not null references public.cohortes(id) on delete cascade,
  type          text not null check (type in ('devoir','ressource')),
  titre         text not null,
  description   text,
  lien          text,            -- lien externe (Drive, YouTube…)
  fichier_path  text,            -- fichier dans le bucket privé « ressources »
  fichier_nom   text,
  echeance      date,            -- pour un devoir
  cree_par      text
);
create index if not exists ressources_cohorte_idx on public.ressources (cohorte_id, created_at desc);

-- Sécurité : comme les autres tables, aucun accès direct ; le serveur passe par la clé service_role.
alter table public.seances    enable row level security;
alter table public.presences  enable row level security;
alter table public.etapes     enable row level security;
alter table public.ressources enable row level security;

-- Fichiers partagés avec les cohortes (privés : liens temporaires générés par le serveur)
insert into storage.buckets (id, name, public, file_size_limit)
values ('ressources', 'ressources', false, 4194304)
on conflict (id) do nothing;
