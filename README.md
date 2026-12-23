# Institut Islamique Al-Yusr — application web

Phase 1 (pré-lancement) : site vitrine, pré-inscription, test de niveau et back-office de constitution des cohortes.
Disponible en **français, anglais et arabe** (l'arabe s'affiche de droite à gauche).

## Choix techniques

| Élément | Choix | Pourquoi |
|---|---|---|
| Langage | **TypeScript** | Typage strict, moins d'erreurs en production |
| Framework | **Next.js 16** (App Router) + **Tailwind CSS 4** | Pages rapides, bon référencement, PWA possible plus tard |
| Base de données, fichiers, comptes | **Supabase** (PostgreSQL), région **Paris (eu-west-3)** | Datacenter le plus proche de Dakar, sauvegardes, authentification prête pour la phase 2 |
| Hébergement | **Vercel**, région **cdg1 (Paris)** | Déploiement automatique, HTTPS et CDN mondial (Dakar, Europe, diaspora) |
| Langues | Routage `/fr`, `/en`, `/ar` + dictionnaires dans `src/i18n/dictionaries/` | Natif Next.js, aucune dépendance |
| Communication | WhatsApp : liens `wa.me` (phase 1), puis WhatsApp Cloud API pour les rappels automatiques (phase 2) | |
| Paiement (à venir) | Agrégateur **PayDunya** : Wave, Orange Money, Free Money, carte | Acteur sénégalais, tous les moyens locaux |

**Coût mensuel estimé au lancement :** Vercel Pro environ 20 $ + Supabase Pro environ 25 $, soit environ **27 000 FCFA/mois**.
Pendant le développement, les offres gratuites suffisent. Attention : l'offre gratuite de Vercel (Hobby) est interdite à l'usage commercial. Il faut passer en Pro avant d'encaisser des paiements.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # puis compléter
npm run dev                  # http://localhost:3000
```

Sans les variables Supabase, l'app fonctionne en **mode démonstration** : les formulaires s'affichent mais rien n'est enregistré.

## Mettre en place Supabase

1. Créer un projet sur supabase.com, région **West EU (Paris)**.
2. SQL Editor : exécuter dans l'ordre les scripts de `supabase/migrations/` (`0001_init.sql`, puis `0002_offre_dix_formations.sql`). Ils créent les tables, la règle des 10 élèves par cohorte, les 10 formations avec leurs tarifs et le bucket audio privé.
3. Copier `URL` et la clé `service_role` dans `.env.local`.
4. Les tarifs affichés sur le site (inscription et mensualité, FCFA pour le Sénégal, euros à l'international) sont dans `src/lib/catalog.ts`. En cas de changement, mettre aussi à jour la table `tarifs`.

## Déployer sur Vercel

1. Pousser le dépôt sur GitHub, puis l'importer dans Vercel.
2. Settings → Functions → Region : **cdg1 (Paris)**.
3. Ajouter les variables de `.env.example` dans Settings → Environment Variables.
4. Brancher le domaine **institut-alyusr.com** (enregistré chez Cloudflare) :
   - Vercel → Settings → Domains → ajouter `institut-alyusr.com` et `www.institut-alyusr.com` (redirection de www vers le domaine principal).
   - Cloudflare → DNS : créer les enregistrements indiqués par Vercel (en général `A @ → 76.76.21.21` et `CNAME www → cname.vercel-dns.com`), en mode **DNS only** (nuage gris).
   - Cloudflare → SSL/TLS : mode **Full (strict)** si le proxy est activé plus tard.

## Structure

```
src/
  app/[lang]/            pages (accueil, formations, inscription, evaluation, admin)
  i18n/                  langues : config + dictionnaires fr / en / ar
  lib/catalog.ts         offre, créneaux, niveaux, seuils 7/10, tarifs
  lib/supabase.ts        accès base (serveur uniquement)
  lib/whatsapp.ts        liens WhatsApp, normalisation des numéros
  proxy.ts               redirection de langue + protection du back-office
supabase/migrations/     schéma SQL
public/brand/            logo vectoriel extrait de la charte
```

## Ajouter ou modifier un texte

Modifier la même clé dans les trois fichiers `src/i18n/dictionaries/fr.json`, `en.json` et `ar.json`.
TypeScript signale une clé manquante au moment de la compilation.
