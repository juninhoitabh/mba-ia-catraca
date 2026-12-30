CREATE TABLE tickets (
  id text PRIMARY KEY,
  event_id text NOT NULL REFERENCES events (id),
  participant_id text REFERENCES accounts (id),
  buyer_email text NOT NULL,
  code text NOT NULL UNIQUE,
  price_cents integer NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'declined', 'cancelled', 'refunded')),
  checked_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX tickets_event_idx ON tickets (event_id, status);
CREATE INDEX tickets_participant_idx ON tickets (participant_id);

CREATE TABLE payments (
  ticket_id text PRIMARY KEY REFERENCES tickets (id),
  outcome text NOT NULL CHECK (outcome IN ('approved', 'declined')),
  responds_at timestamptz NOT NULL,
  settled_at timestamptz
);

CREATE INDEX payments_unsettled_idx ON payments (responds_at) WHERE settled_at IS NULL;

-- The only definition of occupied and available seats (R05).
CREATE VIEW event_availability AS
SELECT
  events.id AS event_id,
  seats.occupied,
  CASE WHEN events.status = 'cancelled' THEN 0 ELSE events.capacity - seats.occupied END AS available
FROM events
CROSS JOIN LATERAL (
  SELECT count(*)::integer AS occupied
  FROM tickets
  WHERE tickets.event_id = events.id AND tickets.status IN ('pending', 'confirmed')
) AS seats;
