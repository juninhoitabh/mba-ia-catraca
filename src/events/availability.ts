import type { Queryable } from "../db/database.ts";

export async function availableSeats(db: Queryable, eventId: string): Promise<number> {
  return (await readSeats(db, eventId)).available;
}

export async function occupiedSeats(db: Queryable, eventId: string): Promise<number> {
  return (await readSeats(db, eventId)).occupied;
}

async function readSeats(db: Queryable, eventId: string) {
  const result = await db.query<{ occupied: number; available: number }>(
    "SELECT occupied, available FROM event_availability WHERE event_id = $1",
    [eventId],
  );
  return result.rows[0];
}
