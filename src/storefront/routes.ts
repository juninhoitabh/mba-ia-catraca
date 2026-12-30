import type { FastifyInstance, FastifyRequest } from "fastify";
import { currentAccount, requireRole } from "../accounts/access.ts";
import type { Database } from "../db/database.ts";
import { findEventOnSale, listEventsOnSale } from "../events/events.ts";
import type { PaymentGateway } from "../sales/gateway.ts";
import { listParticipantTickets, purchaseTicket } from "../sales/tickets.ts";
import { textField } from "../web/form.ts";
import { sendNotFound, sendPage } from "../web/page.ts";
import { eventView, soldOutMessage, storefrontView, ticketListView } from "./views.ts";

type EventRequest = FastifyRequest<{ Params: { id: string } }>;

const rejections = {
  invalid_card: { status: 422, message: "O número do cartão precisa ter 16 dígitos." },
  sold_out: { status: 409, message: soldOutMessage },
};

export function storefrontRoutes(app: FastifyInstance, db: Database, gateway: PaymentGateway): void {
  const guarded = { preHandler: requireRole("participant") };

  app.get("/", async (request, reply) =>
    sendPage(request, reply, {
      title: "Eventos",
      content: storefrontView(await listEventsOnSale(db)),
    }),
  );

  app.get("/events/:id", async (request: EventRequest, reply) => {
    const event = await findEventOnSale(db, request.params.id);
    if (!event) return sendNotFound(request, reply);
    return sendPage(request, reply, {
      title: event.name,
      content: eventView(event, request.account),
    });
  });

  app.post("/events/:id/purchases", guarded, async (request: EventRequest, reply) => {
    const participant = currentAccount(request);
    const eventId = request.params.id;
    const purchase = await purchaseTicket(db, gateway, {
      eventId,
      participantId: participant.id,
      buyerEmail: participant.email,
      cardNumber: textField(request.body, "cardNumber"),
    });
    if (purchase.result === "purchased") return reply.redirect("/tickets", 303);

    const event = await findEventOnSale(db, eventId);
    if (purchase.result === "event_not_available" || !event) return sendNotFound(request, reply);
    const { status, message } = rejections[purchase.result];
    return sendPage(request, reply, {
      title: event.name,
      content: eventView(event, participant, message),
      status,
    });
  });

  app.get("/tickets", guarded, async (request, reply) =>
    sendPage(request, reply, {
      title: "Meus ingressos",
      content: ticketListView(await listParticipantTickets(db, currentAccount(request).id)),
    }),
  );
}
