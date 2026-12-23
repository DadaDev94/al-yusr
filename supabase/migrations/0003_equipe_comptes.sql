-- Institut Islamique Al-Yusr — comptes individuels du back-office
-- Chaque membre de l'équipe a son compte Supabase Auth (e-mail + mot de passe).
-- La table « equipe » dit qui a accès au back-office, avec quel rôle.

create table public.equipe (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  created_at       timestamptz not null default now(),
  email            text not null,
  nom              text not null,
  role             text not null default 'membre' check (role in ('admin','membre')),
  actif            boolean not null default true,
  doit_changer_mdp boolean not null default true   -- mot de passe provisoire à remplacer
);

-- Aucun accès depuis le navigateur : seul le serveur (clé secrète) lit et écrit cette table.
alter table public.equipe enable row level security;

-- Traçabilité : qui a modifié le suivi d'un candidat, et quand.
alter table public.candidatures add column if not exists maj_par text;
alter table public.candidatures add column if not exists maj_le  timestamptz;
