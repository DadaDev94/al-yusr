-- Institut Islamique Al-Yusr — corrections issues de la revue critique (déc. 2026)
-- Niveau de lecture : nouveau palier « je lis couramment, sans les règles du Tajwīd » (courant),
-- et « non_concerne » quand aucune formation choisie ne demande le niveau de lecture.
alter table public.candidatures drop constraint if exists candidatures_niveau_declare_check;
alter table public.candidatures add constraint candidatures_niveau_declare_check
  check (niveau_declare in ('grand_debutant','intermediaire','courant','avance','ne_sait_pas','non_concerne'));
