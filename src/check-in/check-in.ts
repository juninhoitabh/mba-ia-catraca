import { inTransaction, type Database } from "../db/database.ts";
import { lockEvent } from "../events/events.ts";
import type { TicketStatus } from "../sales/tickets.ts";

export type CheckInResult =
  | "invalid_ticket"
  | "event_cancelled"
  | "not_confirmed"
  | "already_used"
  | "admitted";

/** Applies the first situation that holds, in the order of R10. */
export function checkIn(
  db: Database,
  eventId: string,
  organizerId: string,
  code: string,
): Promise<CheckInResult | "event_not_found"> {
  return inTransaction(db, async (tx) => {
    // Check-ins and the cancellation of the same event queue here.
    const event = await lockEvent(tx, eventId);
    if (event?.organizerId !== organizerId) return "event_not_found";

    const { rows } = await tx.query<{ id: string; status: TicketStatus; used: boolean }>(
      `SELECT id, status, checked_in_at IS NOT NULL AS used
       FROM tickets WHERE event_id = $1 AND code = $2`,
      [eventId, code.toUpperCase()],
    );
    const ticket = rows[0];
    if (!ticket) return "invalid_ticket";
    if (event.status === "cancelled") return "event_cancelled";
    if (ticket.status !== "confirmed") return "not_confirmed";
    if (ticket.used) return "already_used";

    await tx.query("UPDATE tickets SET checked_in_at = now() WHERE id = $1", [ticket.id]);
    return "admitted";
  });
}
