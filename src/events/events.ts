import { inTransaction, type Database, type Queryable } from "../db/database.ts";
import { newId } from "../ids.ts";

export type EventStatus = "draft" | "published" | "cancelled";

export interface EventDetails {
  name: string;
  startsAt: Date;
  venue: string;
  capacity: number;
  priceCents: number;
}

export interface EventRecord extends EventDetails {
  id: string;
  organizerId: string;
  status: EventStatus;
}

export type EventChange = "done" | "not_found" | "event_cancelled";

const eventColumns = `id, organizer_id AS "organizerId", name, starts_at AS "startsAt", venue,
  capacity, price_cents AS "priceCents", status`;

export async function createEvent(
  db: Queryable,
  organizerId: string,
  details: EventDetails,
): Promise<string> {
  const id = newId("evt");
  await db.query(
    `INSERT INTO events (id, organizer_id, name, starts_at, venue, capacity, price_cents)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      organizerId,
      details.name,
      details.startsAt,
      details.venue,
      details.capacity,
      details.priceCents,
    ],
  );
  return id;
}

export async function listOwnedEvents(db: Queryable, organizerId: string): Promise<EventRecord[]> {
  const result = await db.query<EventRecord>(
    `SELECT ${eventColumns} FROM events WHERE organizer_id = $1 ORDER BY starts_at, id`,
    [organizerId],
  );
  return result.rows;
}

export async function findOwnedEvent(
  db: Queryable,
  id: string,
  organizerId: string,
): Promise<EventRecord | null> {
  const result = await db.query<EventRecord>(
    `SELECT ${eventColumns} FROM events WHERE id = $1 AND organizer_id = $2`,
    [id, organizerId],
  );
  return result.rows[0] ?? null;
}

export async function listEventsOnSale(db: Queryable): Promise<EventRecord[]> {
  const result = await db.query<EventRecord>(
    `SELECT ${eventColumns} FROM events WHERE status = 'published' ORDER BY starts_at, id`,
  );
  return result.rows;
}

/** Holds the event row until the transaction ends. Always lock the event before its tickets. */
export async function lockEvent(tx: Queryable, id: string): Promise<EventRecord | null> {
  const result = await tx.query<EventRecord>(
    `SELECT ${eventColumns} FROM events WHERE id = $1 FOR UPDATE`,
    [id],
  );
  return result.rows[0] ?? null;
}

export function updateEvent(
  db: Database,
  id: string,
  organizerId: string,
  details: EventDetails,
): Promise<EventChange> {
  return changeOwnedEvent(db, id, organizerId, async (tx) => {
    await tx.query(
      `UPDATE events
       SET name = $2, starts_at = $3, venue = $4, capacity = $5, price_cents = $6
       WHERE id = $1`,
      [id, details.name, details.startsAt, details.venue, details.capacity, details.priceCents],
    );
  });
}

export function publishEvent(db: Database, id: string, organizerId: string): Promise<EventChange> {
  return changeOwnedEvent(db, id, organizerId, async (tx) => {
    await tx.query("UPDATE events SET status = 'published' WHERE id = $1", [id]);
  });
}

function changeOwnedEvent(
  db: Database,
  id: string,
  organizerId: string,
  change: (tx: Queryable) => Promise<void>,
): Promise<EventChange> {
  return inTransaction(db, async (tx) => {
    const event = await lockEvent(tx, id);
    if (event?.organizerId !== organizerId) return "not_found";
    if (event.status === "cancelled") return "event_cancelled";
    await change(tx);
    return "done";
  });
}
