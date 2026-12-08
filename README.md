# CalMob — Calculateur Mobilité Employeur (2R Aventure)

Static web app (vanilla JS + ES modules, no build step) for simulating and
comparing employer mobility costs in France. A 7-step wizard (Accueil →
Structure → Déplacements → Flotte & Budget → RH → Contact → Bilan) produces
an employer mobility assessment: estimated mobility costs, a savings action
plan, and regulatory obligations (PDME).

Deployed on GitHub Pages: <https://2raventure.github.io/cout-vehicule/>

## Structure

```
index.html          markup only — 7 wizard screens + bilan tabs
assets/
  css/main.css      styles (brand: dark teal #004A4F / teal #3ECDC5, Asap)
  img/              images
  favicon.svg
data/               reference datasets loaded at startup (fetch)
  aom.json          autorités organisatrices de mobilité (BANATIC)
  cp.json           code postal → [indice AOM, ville, taux VM?]
  dept.json         département → indice AOM (fallback)
  aomdir.json       annuaire AOM détaillé (dispositifs locaux)
  tc.json           réseaux de transport en commun par département
js/                 ES modules (loaded by index.html via js/main.js)
  config.js         BREVO / STORE / constants
  state.js          shared mutable state
  data.js           dataset loading
  utils.js          fmt / field helpers
  geo.js            régions, lookupAOM, getVMTaux, isSIMOUV, getAOMDirEntry
  inputs.js         handlers des champs (étapes 1–4)
  calc.js           moteur de calcul
  render.js         rendus DOM (KPI, obligations, ressources, FAQ)
  eco.js            plan d'action (leviers, économies)
  services.js       Brevo (étape 5) + Supabase store (étape 6)
  nav.js            stepper, onglets, accordéons
  pdf.js            export PDF du bilan
  main.js           bootstrap : loadData → bindings → init
test/               smoke tests (node --test + jsdom, dev only)
supabase/schema.sql DDL for the calmob_snapshots cold-store table + RLS
```

## Dev

Requires any static HTTP server (ES modules + fetch don't work over `file://`):

```bash
npm run dev          # npx serve .
# ou : python3 -m http.server 8000
```

Then open <http://localhost:3000> (or :8000).

Tests (dev-only dependencies) :

```bash
npm install          # once — installs jsdom
npm test             # node --test test/*.test.mjs
```

## Release flow

- Daily work happens on **`develop`** (or feature branches merged into it).
- Merging `develop` → **`main`** triggers `.github/workflows/release.yml`:
  smoke tests → tag `vYYYY.MM.DD` (+ GitHub Release with auto notes) →
  deploy to GitHub Pages.
- `.github/workflows/ci.yml` runs the same smoke tests on pushes to
  `develop` and on pull requests.
- **Prerequisite (one-time)**: set *Settings → Pages → Source = "GitHub
  Actions"* on `2raventure/cout-vehicule`. The deploy job publishes only
  `index.html`, `calculateur_mobilite_2raventure.html` (redirect stub to
  `/cout-vehicule/`), `assets/`, `data/`, `js/` (README, tests and
  `supabase/` stay out of the public artifact).

## Integrations

- **Brevo capture** (step 5): contact info is POSTed to a Brevo
  subscription-form endpoint (`BREVO` in `js/config.js`) when at least one
  consent box is checked; `CONSENT_AOM` / `CONSENT_NL` flag attributes
  record which. Unchecked boxes or invalid email = nothing sent.
- **Snapshot store** (step 6): on reaching the Bilan step, a full session
  snapshot (all inputs, computed results, action-plan selections) is
  appended to Supabase (`STORE` in `js/config.js`). Contact fields (PII)
  are only included when at least one consent box is checked; otherwise
  the row is anonymous. Silent, never blocks navigation.
- Content is in French; cost figures are in EUR with `fr-FR` formatting.

## Data store (Supabase)

Every session that reaches the Bilan step is stored in `calmob_snapshots` —
a cold store for later analysis (SQL, exports, BI tools). Rows are
**append-only**: one row per send, `session_id` groups snapshots from the
same browser session (take the latest `created_at` per session for the
current state). Identical repeat visits are deduplicated client-side.
Contact fields (`payload.contact`, `email` column) are only populated when
at least one step-5 consent box is checked — `consent_aom`/`consent_nl`
flag which.

Row shape: a few queryable columns (`email`, `code_postal`, `aom`,
`secteur`, `nb_sal`, `grand_total`, `consent_*`, timestamps) plus a
`payload` jsonb column holding the complete snapshot — `contact`, `geo`,
`inputs`, `results`, `eco`, `meta`.

### Setup (one-time)

1. Create a free [Supabase](https://supabase.com) project.
2. SQL Editor → run [`supabase/schema.sql`](supabase/schema.sql).
3. Settings → API → copy the **Project URL** and the **`anon` `public`**
   key into `STORE.URL` / `STORE.KEY` in `js/config.js` (leave empty to
   disable).
4. Push to `main` — GitHub Pages redeploys automatically.

### Security notes

- The `publishable` key is public by design; grants + RLS give it **INSERT
  only — no SELECT/UPDATE**, so nobody can read or modify the table with
  the key embedded in the widget.
- Reads require the `service_role`/`secret` key or the SQL Editor
  (dashboard) — keep the secret key out of the repo and the widget.
- Endpoint is publicly writable (same exposure as the Brevo form URL):
  junk inserts are possible. Rows can't be read back or altered, and
  `session_id` is a random UUID per page load.

### Querying

```sql
-- latest snapshots with key figures
select created_at, email, code_postal, aom, secteur, nb_sal, grand_total
from public.calmob_snapshots
order by created_at desc;

-- latest snapshot per session
select distinct on (session_id) *
from public.calmob_snapshots
order by session_id, created_at desc;

-- anything else lives in payload, e.g. average fleet size
select avg((payload->'inputs'->>'nb_veh')::numeric)
from public.calmob_snapshots;
```

### Manual test

```bash
curl -X POST "https://<project-ref>.supabase.co/rest/v1/calmob_snapshots" \
  -H "apikey: <publishable-key>" \
  -H "Authorization: Bearer <publishable-key>" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=minimal" \
  -d '[{"session_id": "'"$(uuidgen)"'", "consent_aom": true, "payload": {"v":1}}]'
# → 201. A GET on the same URL returns 401 (write-only).
```

## Embed

To embed the widget in a page (e.g. WordPress), iframe the deployed URL and
size the frame to at least ~700px wide.
