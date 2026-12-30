import { createHash, timingSafeEqual } from "node:crypto";
import type { FastifyError, FastifyInstance, FastifyReply } from "fastify";
import { isEmail } from "../accounts/accounts.ts";
import type { Database } from "../db/database.ts";
import { listEventsOnSale } from "../events/events.ts";
import type { PaymentGateway } from "../sales/gateway.ts";
import { findTicket, purchaseTicket } from "../sales/tickets.ts";
import { rawField } from "../web/form.ts";
import { toLocalIso } from "../web/format.ts";

const errorStatus = {
  unauthorized: 401,
  not_found: 404,
  event_not_available: 404,
  ticket_not_found: 404,
  sold_out: 409,
  invalid_request: 422,
  internal_error: 500,
};

type ErrorCode = keyof typeof errorStatus;

declare module "fastify" {
  interface FastifyContextConfig {
    /** Error for an id that PostgreSQL cannot read as text. */
    notFoundError?: ErrorCode;
  }
}

function sendError(reply: FastifyReply, error: ErrorCode): FastifyReply {
  return reply.status(errorStatus[error]).send({ error });
}

const digest = (value: string) => createHash("sha256").update(value).digest();

export function partnerRoutes(
  api: FastifyInstance,
  db: Database,
  gateway: PaymentGateway,
  apiKey: string,
): void {
  const keyDigest = digest(apiKey);

  api.addHook("onRequest", async (request, reply) => {
    const key = String(request.headers["x-api-key"] ?? "");
    if (!timingSafeEqual(digest(key), keyDigest)) return sendError(reply, "unauthorized");
  });

  api.setNotFoundHandler((_request, reply) => sendError(reply, "not_found"));
  api.setErrorHandler<FastifyError>((error, request, reply) => {
    const { notFoundError } = request.routeOptions.config;
    if (error.code === "22021" && notFoundError) return sendError(reply, notFoundError);
    // Fastify only rejects a request of this API by itself when it cannot read the body.
    if (error.statusCode && error.statusCode < 500) return sendError(reply, "invalid_request");
    request.log.error(error);
    return sendError(reply, "internal_error");
  });

  api.get("/events", async () =>
    (await listEventsOnSale(db)).map(({ id, name, startsAt, priceCents, availableSeats }) => ({
      id,
      name,
      startsAt: toLocalIso(startsAt),
      priceCents,
      availableSeats,
    })),
  );

  api.post<{ Params: { eventId: string } }>(
    "/events/:eventId/purchases",
    { config: { notFoundError: "event_not_available" } },
    async (request, reply) => {
      const buyerEmail = rawField(request.body, "buyerEmail");
      if (!isEmail(buyerEmail)) return sendError(reply, "invalid_request");

      const purchase = await purchaseTicket(db, gateway, {
        eventId: request.params.eventId,
        participantId: null,
        buyerEmail,
        cardNumber: rawField(request.body, "cardNumber"),
      });
      if (purchase.result === "invalid_card") return sendError(reply, "invalid_request");
      if (purchase.result !== "purchased") return sendError(reply, purchase.result);
      const { ticketId, code } = purchase;
      return reply.status(202).send({ ticketId, code, status: "pending" });
    },
  );

  api.get<{ Params: { ticketId: string } }>(
    "/tickets/:ticketId",
    { config: { notFoundError: "ticket_not_found" } },
    async (request, reply) => {
      const ticket = await findTicket(db, request.params.ticketId);
      if (!ticket) return sendError(reply, "ticket_not_found");
      const { id, code, eventId, status, checkedIn } = ticket;
      return { ticketId: id, code, eventId, status, checkedIn };
    },
  );
}
