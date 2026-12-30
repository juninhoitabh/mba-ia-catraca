CREATE TABLE accounts (
  id text PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('organizer', 'participant')),
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  account_id text NOT NULL REFERENCES accounts (id),
  expires_at timestamptz NOT NULL
);
