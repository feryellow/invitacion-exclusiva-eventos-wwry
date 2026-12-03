CREATE TABLE IF NOT EXISTS pavon_solicitudes (
  id text PRIMARY KEY,
  email text NOT NULL,
  pase text NOT NULL,
  estado text NOT NULL DEFAULT 'pendiente',
  datos jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS pavon_solicitudes_email_activa ON pavon_solicitudes (email) WHERE estado <> 'cancelada';
CREATE INDEX IF NOT EXISTS pavon_solicitudes_pase ON pavon_solicitudes (pase);
CREATE TABLE IF NOT EXISTS pavon_config (
  clave text PRIMARY KEY,
  valor jsonb NOT NULL
);
