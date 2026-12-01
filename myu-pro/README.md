# MYU Pro International

Application de gestion pour professionnelles de la beauté : clients, prestations, rendez-vous,
acomptes et abonnement à 19 €/mois. Interface noir et or, en français et en anglais, pensée pour le mobile
(installable sur l'écran d'accueil).

Ce dossier est **indépendant** du site MYU Beauty Studio (racine du dépôt) : il est déployé
sur un projet Vercel séparé (`myu-pro-international`) et ne modifie aucun fichier du site.

## Fonctionnalités

| Module | Contenu |
|---|---|
| Accueil | RDV du jour et de la semaine, CA du mois (RDV réalisés), acomptes encaissés et en attente, prochains RDV |
| Clients | Fiche (nom, téléphone, e-mail, anniversaire, notes), recherche, historique des RDV et acomptes |
| Prestations | Nom, catégorie, durée, prix, acompte demandé, active / inactive |
| Rendez-vous | Vue jour (navigation), à venir, tous ; statut (en attente, confirmé, réalisé, annulé, absent) ; prix, durée et acompte remplis depuis la prestation ; indicateur « acompte dû / réglé » |
| Acomptes | Montant, moyen (carte, espèces, virement, en ligne), statut (à encaisser, encaissé, remboursé), lien avec le RDV ; totaux et filtres |
| Abonnement | Formule MYU Pro 19 €/mois, essai gratuit de 14 jours, résiliation. **Aucun paiement n'est déclenché** tant qu'un prestataire n'est pas branché |
| Réglages | Langue FR/EN, nom de l'institut, export JSON des données, déconnexion |

## Les deux modes de données

- **Démo** (par défaut tant que la clé Supabase n'est pas configurée) : les données sont enregistrées
  dans le navigateur de l'appareil, avec des exemples pour essayer.
- **En ligne (Supabase)** : comptes par e-mail et mot de passe, données dans le projet Supabase
  `xyvhlbrdqezepmxyqbui`, chaque professionnelle ne voit que ses propres données (RLS).

## Activer Supabase (2 étapes, ~3 minutes)

1. **Supabase → SQL Editor** : coller le contenu de `supabase-schema.sql` et cliquer *Run*.
   Les tables sont préfixées `pro_` : aucune table existante n'est modifiée.
2. **Vercel → projet `myu-pro-international` → Settings → Environment Variables** : ajouter
   `SUPABASE_ANON_KEY` = la clé *anon public* (Supabase → Project Settings → API), puis *Redeploy*.

Ne jamais mettre la clé `service_role` dans le navigateur ni dans ce dépôt.

## Fichiers

- `index.html`, `app.js`, `styles.css` : l'application (JavaScript sans étape de build)
- `supabase.js` : bibliothèque officielle supabase-js 2.45.4 (copie locale)
- `api/config.js` : fonction Vercel qui transmet l'URL et la clé publique Supabase
- `supabase-schema.sql` : tables, sécurité RLS, garde-fou sur le statut d'abonnement
- `manifest.json`, `icon.svg` : installation sur mobile

## Reste à faire

- Brancher le paiement de l'abonnement (Stripe Billing ou SumUp) + webhook serveur qui passe
  `pro_subscriptions.status` à `active` ; le schéma bloque déjà ce statut depuis le navigateur.
- Encaissement en ligne des acomptes (lien de paiement) : aujourd'hui l'acompte est enregistré manuellement.
- Rappels SMS / e-mail avant rendez-vous, prise de RDV en ligne par les clientes.
