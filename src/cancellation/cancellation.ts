import { inTransaction, type Database } from "../db/database.ts";
import { lockEvent, type EventChange } from "../events/events.ts";

export type EventCancellation = EventChange | "event_not_published";

/**
 * Cancels the event and its active tickets together. Payments are left alone: the settlement worker
 * locks a payment before its ticket, so locking them here in the opposite order could deadlock.
 */
export function cancelEvent(
  db: Database,
  id: string,
  organizerId: string,
): Promise<EventCancellation> {
  return inTransaction(db, async (tx) => {
    const event = await lockEvent(tx, id);
    if (event?.organizerId !== organizerId) return "not_found";
    if (event.status === "cancelled") return "event_cancelled";
    if (event.status !== "published") return "event_not_published";

    await tx.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [id]);
    await tx.query(
      `UPDATE tickets
       SET status = CASE status WHEN 'confirmed' THEN 'refunded' ELSE 'cancelled' END
       WHERE event_id = $1 AND status IN ('confirmed', 'pending')`,
      [id],
    );
    return "done";
  });
}
