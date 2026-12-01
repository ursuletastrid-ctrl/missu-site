# Tests FLOWA

Prérequis : Node 18+, Playwright (`npm i -D playwright`) et PGlite (`npm i -D @electric-sql/pglite`).

```bash
node tests/server.js "$PWD" 8766 &           # serveur local (imite Vercel)
node tests/flowa-demo.js                      # application en mode démo (46 tests)
node tests/flowa-live.js                      # mode en ligne contre une API Supabase simulée (20)
node tests/booking-e2e.js                     # réservation en ligne de bout en bout (21)
node tests/overflow.js                        # aucun débordement horizontal, 320 px, FR/EN (22)
node tests/billing-test.js "$PWD/api"         # paiement Stripe désactivé / signatures / webhook (17)
node tests/sqltest.mjs supabase-schema.sql    # schéma SQL dans PostgreSQL réel (PGlite) : RLS, réservations, garde-fous (27)
```
Les captures d'écran sont écrites dans `tests/shots/` (non versionné).
