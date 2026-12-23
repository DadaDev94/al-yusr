-- Institut Islamique Al-Yusr — offre à 10 formations et tarifs des affiches (déc. 2026)
-- Sénégal : FCFA (XOF) · International : euros (EUR)
-- Chaque formation a ses frais d'inscription et sa mensualité.

-- Cohortes : nouvelles formations ---------------------------------------------
alter table public.cohortes drop constraint if exists cohortes_formation_check;
alter table public.cohortes add constraint cohortes_formation_check check (formation in (
  'lecture_coranique','langue_arabe','coran_tajwid','fiqh','sira','sciences_coran',
  'hadith','aqida','trio','soufisme'));

-- Tarifs : une ligne par formation et par zone ----------------------------------
-- La table de la migration 0001 ne contenait que des montants vides : elle est recréée.
drop table if exists public.tarifs;
create table public.tarifs (
  formation     text not null check (formation in (
                  'lecture_coranique','langue_arabe','coran_tajwid','fiqh','sira','sciences_coran',
                  'hadith','aqida','trio','soufisme')),
  zone          text not null check (zone in ('national','diaspora')),
  inscription   int  not null check (inscription >= 0),
  mensualite    int  not null check (mensualite >= 0),
  devise        text not null check (devise in ('XOF','EUR')),
  primary key (formation, zone)
);
alter table public.tarifs enable row level security;

insert into public.tarifs (formation, zone, inscription, mensualite, devise) values
  ('lecture_coranique','national', 15000, 15000, 'XOF'), ('lecture_coranique','diaspora', 25, 25, 'EUR'),
  ('langue_arabe',     'national', 20000, 20000, 'XOF'), ('langue_arabe',     'diaspora', 35, 35, 'EUR'),
  ('coran_tajwid',     'national', 15000, 20000, 'XOF'), ('coran_tajwid',     'diaspora', 25, 35, 'EUR'),
  ('fiqh',             'national', 15000, 15000, 'XOF'), ('fiqh',             'diaspora', 25, 25, 'EUR'),
  ('sira',             'national', 15000, 15000, 'XOF'), ('sira',             'diaspora', 25, 25, 'EUR'),
  ('sciences_coran',   'national', 20000, 20000, 'XOF'), ('sciences_coran',   'diaspora', 35, 35, 'EUR'),
  ('hadith',           'national', 15000, 15000, 'XOF'), ('hadith',           'diaspora', 25, 25, 'EUR'),
  ('aqida',            'national', 20000, 20000, 'XOF'), ('aqida',            'diaspora', 35, 35, 'EUR'),
  ('trio',             'national', 35000, 35000, 'XOF'), ('trio',             'diaspora', 55, 55, 'EUR'),
  ('soufisme',         'national', 25000, 25000, 'XOF'), ('soufisme',         'diaspora', 40, 40, 'EUR');

-- Paiements : la devise suit la zone (euros pour l'international) -------------
alter table public.paiements add constraint paiements_devise_check check (devise in ('XOF','EUR'));
