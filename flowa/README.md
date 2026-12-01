# FLOWA — Let your business flow.

*Your business. Your freedom.*

Logiciel intelligent de gestion et de développement des entreprises indépendantes.
Marché initial : beauté, bien-être, tatouage, dermopigmentation (PMU / SMP).
Architecture prévue pour : coachs, photographes, consultants, indépendants, entreprises de services, coworkings.

Établissement pilote : **MYU Beauty Studio** (données de démonstration).

> **Indépendance vis-à-vis de MYU.** FLOWA n'utilise ni le code, ni la base, ni le projet Vercel
> du site MYU Beauty Studio. Ce dossier est hébergé provisoirement dans le dépôt `missu-site`
> (branche de travail, jamais fusionnée) uniquement parce que la session de développement ne pouvait
> pas créer de dépôt GitHub. Il est autonome : il suffit de le copier tel quel à la racine
> d'un nouveau dépôt `flowa`.

## Pages

| URL | Contenu |
|---|---|
| `/` | Landing page commerciale bilingue (FR/EN), tarifs, FAQ, mode clair/sombre |
| `/app` | Application (mode en ligne si Supabase est configuré, sinon démo locale) |
| `/app?demo` | Force la démo locale (établissement pilote MYU Beauty Studio) |
| `/r/<adresse>` | Page publique de réservation en ligne d'un établissement (`/r/demo` en démo) |
| `/legal` | Mentions légales, CGV, confidentialité (projet à faire valider) |

## Fonctionnalités opérationnelles (v1.1)

- **Agenda** : vue jour avec navigation, à venir, tous ; statuts ; remplissage auto depuis la prestation ; acompte dû / réglé.
- **Clients** : fiche, recherche, historique, CA par client, anniversaires.
- **Prestations** : durée, prix, acompte, catégorie, active/inactive.
- **Acomptes** : montants, moyens, statuts (à encaisser / encaissé / remboursé), totaux, filtres, lien au RDV.
- **Copilote** : briefing quotidien ; jour sous-exploité (graphique de remplissage) ; prestation phare et conseil
  tarifaire ; prestation peu demandée ; taux d'absence ; clients inactifs > 90 j ; panier moyen ; prévision du mois ;
  générateur de campagnes (4 objectifs × SMS / Instagram / e-mail). Analyses déterministes sur vos données, aucune API payante.
- **Module métier PMU / SMP** : technique, pigments, aiguille, type de peau, contre-indications, consentement,
  date de retouche (auto +6 semaines quand le RDV est réalisé), liste « Retouches à prévoir ».
- **Abonnements** : Starter 19 €, Pro 49 €, Studio 89 € / mois ; essai 14 jours (toutes fonctions) ;
  choix de formule pendant l'essai ; droits par formule ; catalogue d'options (réservation en ligne, SMS, IA générative,
  multi-collaborateurs). **Aucun paiement réel** : l'activation payante est bloquée côté application et côté base.
- **International** : FR/EN, 8 devises (EUR, USD, GBP, CHF, CAD, XOF, XAF, MAD), formats de date localisés.
- **Secteurs** : 9 secteurs au choix à la création de l'établissement.
- **Design** : violet profond, lavande, blanc, anthracite ; dégradés ; animations discrètes (respect de
  `prefers-reduced-motion`) ; mode clair / sombre / automatique ; mobile d'abord, installable (PWA).
- **Données** : export JSON ; multi-établissements avec rôles (owner/admin/staff) prêts côté base.
- **Réservation en ligne** (v1.1) : lien public `/r/<adresse>` ; choix de la prestation, du jour et du créneau
  (calculés selon les horaires d'ouverture, la durée, les RDV existants, dans le fuseau de l'établissement, 2 h de
  prévenance) ; coordonnées + consentement ; acompte annoncé ; la demande arrive « en attente » avec le badge
  « En ligne » et apparaît dans le briefing. La base revérifie tout (horaires, chevauchement, anti-abus : 3 demandes
  en attente max par téléphone) et n'expose jamais les données des clients.
- **Paiement des abonnements (préparé, désactivé)** : Stripe Checkout + webhook signé. Rien ne peut être débité
  tant que `PAYMENTS_ENABLED` n'est pas à `true` avec des clés Stripe valides.
- **Mode hors ligne** : l'application installée s'ouvre sans réseau (service worker « réseau d'abord »).

## Activer la base en ligne (Supabase `xyvhlbrdqezepmxyqbui`)

1. Supabase → **SQL Editor** → coller `supabase-schema.sql` → **Run** (tables `flowa_*`, RLS par établissement,
   fonction `flowa_create_workspace`, garde-fou anti auto-activation d'abonnement).
2. Supabase → **Authentication → URL Configuration** : ajouter l'URL de production FLOWA dans *Site URL / Redirect URLs*.
3. Vercel → projet **flowa** → *Settings → Environment Variables* : `SUPABASE_ANON_KEY` = clé *anon public*
   (Supabase → Project Settings → API), puis **Redeploy**.

Jamais de clé `service_role` dans le navigateur ni dans le dépôt.

## Activer le paiement (uniquement après votre validation)

Variables Vercel : `PAYMENTS_ENABLED=true`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
`STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_STUDIO` (identifiants `price_…` créés dans Stripe,
abonnements mensuels 19 / 49 / 89 €), `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement), `SUPABASE_ANON_KEY`.
Webhook Stripe : `https://<domaine>/api/billing/webhook` (événements `checkout.session.completed`,
`customer.subscription.updated`, `customer.subscription.deleted`). Commencer en mode test Stripe (`sk_test_…`).

## Tests

Voir `tests/README.md` : 155 tests automatisés (application, mode en ligne simulé, réservation, mobile 320 px,
paiement, schéma SQL exécuté dans PostgreSQL).

## Feuille de route

1. Dépôt GitHub `flowa` indépendant (à créer, puis y copier ce dossier).
2. Nom définitif + dépôt de marque (voir l'étude de nom).
3. Paiement des abonnements (Stripe Billing recommandé) + webhook serveur qui passe `status` à `active`.
4. Encaissement en ligne de l'acompte lors de la réservation (Stripe / SumUp).
5. Rappels SMS / e-mail.
6. Copilote IA générative (API Claude) — sur validation du budget.
7. Multi-collaborateurs (formule Studio) : invitations, agendas par membre.
