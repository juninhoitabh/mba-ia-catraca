import { inTransaction, type Database, type Queryable } from "../db/database.ts";
import { availableSeats } from "../events/availability.ts";
import { lockEvent } from "../events/events.ts";
import { newId, randomString } from "../ids.ts";
import type { PaymentGateway } from "./gateway.ts";

export type TicketStatus = "pending" | "confirmed" | "declined" | "cancelled" | "refunded";

export interface PurchaseRequest {
  eventId: string;
  /** Null for tickets sold by a partner. */
  participantId: string | null;
  buyerEmail: string;
  cardNumber: string;
}

export type PurchaseResult =
  | { result: "purchased"; ticketId: string; code: string }
  | { result: "invalid_card" | "event_not_available" | "sold_out" };

export interface ParticipantTicket {
  id: string;
  code: string;
  status: TicketStatus;
  eventName: string;
  startsAt: Date;
}

export interface TicketRecord {
  id: string;
  code: string;
  eventId: string;
  status: TicketStatus;
  checkedIn: boolean;
}

// Without 0, O, 1 and I, which are easily confused when typed at the door.
const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function isCardNumber(value: string): boolean {
  return /^\d{16}$/.test(value);
}

export async function purchaseTicket(
  db: Database,
  gateway: PaymentGateway,
  request: PurchaseRequest,
): Promise<PurchaseResult> {
  if (!isCardNumber(request.cardNumber)) return { result: "invalid_card" };

  return inTransaction(db, async (tx) => {
    // Purchases of the same event queue here, so the seats read below include every earlier sale.
    const event = await lockEvent(tx, request.eventId);
    if (event?.status !== "published") return { result: "event_not_available" };
    if ((await availableSeats(tx, event.id)) < 1) return { result: "sold_out" };

    const ticketId = newId("tkt");
    const code = randomString(codeAlphabet, 8);
    const { outcome, delayMs } = gateway.charge(request.cardNumber);
    await tx.query(
      `INSERT INTO tickets (id, event_id, participant_id, buyer_email, code, price_cents)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [ticketId, event.id, request.participantId, request.buyerEmail, code, event.priceCents],
    );
    await tx.query(
      `INSERT INTO payments (ticket_id, outcome, responds_at)
       VALUES ($1, $2, clock_timestamp() + $3 * interval '1 millisecond')`,
      [ticketId, outcome, delayMs],
    );
    return { result: "purchased", ticketId, code };
  });
}

export async function listParticipantTickets(
  db: Queryable,
  participantId: string,
): Promise<ParticipantTicket[]> {
  const result = await db.query<ParticipantTicket>(
    `SELECT t.id, t.code, t.status, e.name AS "eventName", e.starts_at AS "startsAt"
     FROM tickets t JOIN events e ON e.id = t.event_id
     WHERE t.participant_id = $1
     ORDER BY t.created_at DESC, t.id`,
    [participantId],
  );
  return result.rows;
}

export async function findTicket(db: Queryable, id: string): Promise<TicketRecord | null> {
  const result = await db.query<TicketRecord>(
    `SELECT id, code, event_id AS "eventId", status, checked_in_at IS NOT NULL AS "checkedIn"
     FROM tickets WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}
