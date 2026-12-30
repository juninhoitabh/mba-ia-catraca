import type { Queryable } from "../db/database.ts";

export interface EventDashboard {
  confirmed: number;
  pending: number;
  checkedIn: number;
  availableSeats: number;
  revenueCents: number;
  refunded: number;
}

/** Reads every number (R12) in a single statement, so they all describe the same moment. */
export async function readDashboard(db: Queryable, eventId: string): Promise<EventDashboard> {
  const { rows } = await db.query<EventDashboard>(
    `SELECT
       count(*) FILTER (WHERE t.status = 'confirmed')::integer AS confirmed,
       count(*) FILTER (WHERE t.status = 'pending')::integer AS pending,
       count(*) FILTER (WHERE t.status = 'confirmed' AND t.checked_in_at IS NOT NULL)::integer
         AS "checkedIn",
       a.available AS "availableSeats",
       coalesce(sum(t.price_cents) FILTER (WHERE t.status = 'confirmed'), 0)::float8
         AS "revenueCents",
       count(*) FILTER (WHERE t.status = 'refunded')::integer AS refunded
     FROM event_availability a LEFT JOIN tickets t ON t.event_id = a.event_id
     WHERE a.event_id = $1
     GROUP BY a.available`,
    [eventId],
  );
  return rows[0];
}
