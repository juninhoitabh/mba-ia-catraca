import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { currentAccount, requireRole } from "../accounts/access.ts";
import { cancelEvent, type EventCancellation } from "../cancellation/cancellation.ts";
import { checkIn } from "../check-in/check-in.ts";
import { readDashboard } from "../dashboard/dashboard.ts";
import { inSnapshot, type Database } from "../db/database.ts";
import { readEventForm, validateEventForm } from "../events/event-form.ts";
import {
  createEvent,
  findOwnedEvent,
  listOwnedEvents,
  publishEvent,
  updateEvent,
} from "../events/events.ts";
import { textField } from "../web/form.ts";
import { html } from "../web/html.ts";
import { sendNotFound, sendPage } from "../web/page.ts";
import {
  emptyEventForm,
  eventFormView,
  eventListView,
  managementPath,
  managementView,
  type ManagementFeedback,
} from "./views.ts";

type EventRequest = FastifyRequest<{ Params: { id: string } }>;

export function managementRoutes(app: FastifyInstance, db: Database): void {
  const guarded = { preHandler: requireRole("organizer") };

  async function sendManagement(
    request: EventRequest,
    reply: FastifyReply,
    feedback: ManagementFeedback = {},
    status = 200,
  ) {
    const { id } = request.params;
    // One snapshot, so the event and its numbers never describe different moments.
    const page = await inSnapshot(db, async (tx) => {
      const event = await findOwnedEvent(tx, id, currentAccount(request).id);
      return event && { event, dashboard: await readDashboard(tx, id) };
    });
    if (!page) return sendNotFound(request, reply);
    return sendPage(request, reply, {
      title: page.event.name,
      content: managementView(page.event, page.dashboard, feedback),
      status,
    });
  }

  app.get("/organizer", guarded, async (request, reply) =>
    sendPage(request, reply, {
      title: "Meus eventos",
      content: eventListView(await listOwnedEvents(db, currentAccount(request).id)),
    }),
  );

  app.get("/organizer/events/new", guarded, (request, reply) =>
    sendPage(request, reply, {
      title: "Criar evento",
      content: eventFormView("/organizer/events", "Criar", emptyEventForm),
    }),
  );

  app.post("/organizer/events", guarded, async (request, reply) => {
    const values = readEventForm(request.body);
    const form = validateEventForm(values, new Date());
    if (!form.ok) {
      return sendPage(request, reply, {
        title: "Criar evento",
        content: eventFormView("/organizer/events", "Criar", values, form.errors),
        status: 422,
      });
    }
    const id = await createEvent(db, currentAccount(request).id, form.details);
    return reply.redirect(managementPath(id), 303);
  });

  app.get("/organizer/events/:id", guarded, (request: EventRequest, reply) =>
    sendManagement(request, reply),
  );

  app.post("/organizer/events/:id", guarded, async (request: EventRequest, reply) => {
    const organizerId = currentAccount(request).id;
    const event = await findOwnedEvent(db, request.params.id, organizerId);
    if (!event) return sendNotFound(request, reply);
    if (event.status === "cancelled") return sendChange(request, reply, "event_cancelled");

    const values = readEventForm(request.body);
    const reject = (errors: string[]) =>
      sendManagement(request, reply, { edit: { values, errors } }, 422);

    const form = validateEventForm(values, new Date());
    if (!form.ok) return reject(form.errors);
    const update = await updateEvent(db, event.id, organizerId, form.details);
    if (update === "capacity_below_occupied") {
      return reject(["A lotação não pode ficar abaixo das vagas ocupadas."]);
    }
    return sendChange(request, reply, update);
  });

  app.post("/organizer/events/:id/publish", guarded, async (request: EventRequest, reply) => {
    const organizerId = currentAccount(request).id;
    return sendChange(request, reply, await publishEvent(db, request.params.id, organizerId));
  });

  app.post("/organizer/events/:id/cancel", guarded, async (request: EventRequest, reply) => {
    const organizerId = currentAccount(request).id;
    const event = await findOwnedEvent(db, request.params.id, organizerId);
    if (!event) return sendNotFound(request, reply);
    if (textField(request.body, "confirm") !== "yes") {
      const error = "Marque a caixa de confirmação para cancelar o evento.";
      return sendManagement(request, reply, { error }, 422);
    }
    return sendChange(request, reply, await cancelEvent(db, event.id, organizerId));
  });

  app.post("/organizer/events/:id/check-in", guarded, async (request: EventRequest, reply) => {
    const organizerId = currentAccount(request).id;
    const code = textField(request.body, "code");
    const checkInResult = await checkIn(db, request.params.id, organizerId, code);
    if (checkInResult === "event_not_found") return sendNotFound(request, reply);
    return sendManagement(request, reply, { checkInResult });
  });
}

function sendChange(request: EventRequest, reply: FastifyReply, change: EventCancellation) {
  const path = managementPath(request.params.id);
  switch (change) {
    case "done":
      return reply.redirect(path, 303);
    case "not_found":
      return sendNotFound(request, reply);
    case "event_cancelled":
      return sendPage(request, reply, {
        title: "Evento cancelado",
        content: html`<p>O evento foi cancelado e não pode ser alterado.</p>
<p><a href="${path}">Voltar ao evento</a></p>`,
        status: 409,
      });
    case "event_not_published":
      return sendPage(request, reply, {
        title: "Evento em rascunho",
        content: html`<p>Um rascunho não pode ser cancelado.</p>
<p><a href="${path}">Voltar ao evento</a></p>`,
        status: 409,
      });
  }
}
