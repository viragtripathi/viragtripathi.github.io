-- Run once with psql as the bootstrap administrator on the new orders database.
\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE orders_app LOGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE TABLE public.orders (
    order_id text PRIMARY KEY CHECK (order_id ~ '^[A-Za-z0-9_-]{1,64}$'),
    sku text NOT NULL CHECK (sku ~ '^[A-Za-z0-9_-]{1,64}$'),
    amount_cents integer NOT NULL CHECK (amount_cents > 0),
    created_at timestamptz NOT NULL DEFAULT now()
);
GRANT CONNECT ON DATABASE orders TO orders_app;
GRANT USAGE ON SCHEMA public TO orders_app;
GRANT SELECT, INSERT ON public.orders TO orders_app;
-- Compose supplies a generated local password. In Cloud SQL, prompt securely.
\getenv local_password ORDERS_LOCAL_PASSWORD
\if :{?local_password}
  ALTER ROLE orders_app PASSWORD :'local_password';
\else
  \password orders_app
\endif
COMMIT;
