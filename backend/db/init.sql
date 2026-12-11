-- CalMob — cold store des bilans mobilité employeur
-- Postgres auto-hébergé (remplace Supabase). Exécuté automatiquement au premier
-- démarrage du conteneur postgres via /docker-entrypoint-initdb.d/ — ne se
-- rejoue pas sur un cluster existant (dump/restore pour réinitialiser).
--
-- L'ingestion et la lecture passent par l'API (backend/server.js) — pas de
-- PostgREST ni de rôles anon : la table n'est accessible qu'à l'utilisateur
-- applicatif. Schéma identique à la version Supabase (supabase/schema.sql en
-- git history) pour permettre l'import CSV des lignes existantes.

create table if not exists public.calmob_snapshots (
  id          bigint generated always as identity primary key,
  session_id  uuid        not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  email       text,
  code_postal varchar(10),
  aom         text,
  secteur     varchar(20),
  nb_sal      integer,
  grand_total numeric(14, 2),
  consent_aom boolean,
  consent_nl  boolean,
  -- Snapshot complet : contact, inputs étapes 1–4, résultats calculés (C),
  -- leviers du plan d'action (eco), meta navigateur.
  payload     jsonb       not null
);

create index if not exists calmob_snapshots_session_idx on public.calmob_snapshots (session_id);
create index if not exists calmob_snapshots_created_idx on public.calmob_snapshots (created_at);
create index if not exists calmob_snapshots_cp_idx      on public.calmob_snapshots (code_postal);
create index if not exists calmob_snapshots_email_idx   on public.calmob_snapshots (email);
