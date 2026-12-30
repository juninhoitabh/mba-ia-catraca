import type { Database } from "../../src/db/database.ts";
import { simulatedGateway } from "../../src/sales/gateway.ts";
import { purchaseTicket, type PurchaseResult } from "../../src/sales/tickets.ts";

export const approvedCard = "4000000000000001";
export const declinedCard = "4000000000000002";

export function buyDirectly(
  db: Database,
  eventId: string,
  cardNumber = approvedCard,
  gateway = simulatedGateway,
): Promise<PurchaseResult> {
  return purchaseTicket(db, gateway, {
    eventId,
    participantId: null,
    buyerEmail: "ana@example.com",
    cardNumber,
  });
}

export async function ticketsOf(db: Database, eventId: string) {
  const { rows } = await db.query(
    `SELECT id, code, status, price_cents, checked_in_at
     FROM tickets WHERE event_id = $1 ORDER BY created_at, id`,
    [eventId],
  );
  return rows;
}
