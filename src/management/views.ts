import type { CheckInResult } from "../check-in/check-in.ts";
import type { EventDashboard } from "../dashboard/dashboard.ts";
import type { EventFormValues } from "../events/event-form.ts";
import type { EventRecord, EventStatus } from "../events/events.ts";
import { formatDateTime, formatMoney, toLocalInput } from "../web/format.ts";
import { html, type Html } from "../web/html.ts";
import { alert } from "../web/page.ts";

const statusLabels: Record<EventStatus, string> = {
  draft: "rascunho",
  published: "publicado",
  cancelled: "cancelado",
};

const checkInMessages: Record<CheckInResult, string> = {
  invalid_ticket: "Ingresso inválido para este evento",
  event_cancelled: "Evento cancelado",
  not_confirmed: "Ingresso não confirmado",
  already_used: "Ingresso já utilizado",
  admitted: "Entrada liberada",
};

interface EventEdit {
  values: EventFormValues;
  errors: string[];
}

/** What the last operation has to show on the management page. */
export interface ManagementFeedback {
  edit?: EventEdit;
  checkInResult?: CheckInResult;
  error?: string;
}

export const emptyEventForm: EventFormValues = {
  name: "",
  startsAt: "",
  venue: "",
  capacity: "",
  price: "",
};

export function managementPath(eventId: string): string {
  return `/organizer/events/${eventId}`;
}

export function eventListView(events: EventRecord[]): Html {
  const rows = events.map(
    (event) => html`<tr>
<td><a href="${managementPath(event.id)}">${event.name}</a></td>
<td>${formatDateTime(event.startsAt)}</td>
<td>${statusLabels[event.status]}</td>
</tr>`,
  );
  return html`<p><a href="/organizer/events/new">Criar evento</a></p>
${
  events.length === 0
    ? html`<p>Nenhum evento criado.</p>`
    : html`<table>
<thead><tr><th>Evento</th><th>Início</th><th>Status</th></tr></thead>
<tbody>${rows}</tbody>
</table>`
}`;
}

export function eventFormView(
  action: string,
  submitLabel: string,
  values: EventFormValues,
  errors: string[] = [],
): Html {
  return html`${errors.map((error) => alert(error))}
<form method="post" action="${action}">
<label>Nome <input name="name" value="${values.name}" required></label>
<label>Início (horário de Brasília)
<input type="datetime-local" name="startsAt" value="${values.startsAt}" required></label>
<label>Local <input name="venue" value="${values.venue}" required></label>
<label>Lotação <input type="number" name="capacity" min="1" value="${values.capacity}" required></label>
<label>Preço em reais <input name="price" inputmode="decimal" value="${values.price}" required></label>
<button>${submitLabel}</button>
</form>`;
}

export function managementView(
  event: EventRecord,
  dashboard: EventDashboard,
  { edit = { values: formValues(event), errors: [] }, checkInResult, error }: ManagementFeedback,
): Html {
  return html`${alert(error)}
<p>Status: <strong>${statusLabels[event.status]}</strong></p>
<p>${formatDateTime(event.startsAt)}, ${event.venue}.
Lotação: ${event.capacity}. Preço: ${formatMoney(event.priceCents)}.</p>
${dashboardView(dashboard)}
${event.status === "draft" ? publishView(event) : checkInView(event, checkInResult)}
${event.status === "cancelled" ? null : editView(event, edit)}
${event.status === "published" ? cancelView(event) : null}`;
}

function dashboardView(dashboard: EventDashboard): Html {
  const rows = [
    ["Confirmados", dashboard.confirmed],
    ["Pendentes", dashboard.pending],
    ["Check-ins", dashboard.checkedIn],
    ["Vagas disponíveis", dashboard.availableSeats],
    ["Receita", formatMoney(dashboard.revenueCents)],
    ["Estornados", dashboard.refunded],
  ].map(([label, value]) => html`<tr><th>${label}</th><td>${value}</td></tr>`);
  return html`<h2>Painel</h2>
<table><tbody>${rows}</tbody></table>`;
}

function publishView(event: EventRecord): Html {
  return html`<form method="post" action="${managementPath(event.id)}/publish">
<button>Publicar</button>
</form>`;
}

function checkInView(event: EventRecord, result: CheckInResult | undefined): Html {
  return html`<h2>Check-in</h2>
${result ? html`<p role="${result === "admitted" ? "status" : "alert"}">${checkInMessages[result]}</p>` : null}
<form method="post" action="${managementPath(event.id)}/check-in">
<label>Código do ingresso <input name="code" autocomplete="off" required></label>
<button>Validar entrada</button>
</form>`;
}

function editView(event: EventRecord, edit: EventEdit): Html {
  return html`<h2>Editar</h2>
${eventFormView(managementPath(event.id), "Salvar", edit.values, edit.errors)}`;
}

function cancelView(event: EventRecord): Html {
  return html`<h2>Cancelar evento</h2>
<p>O cancelamento é irreversível: o evento sai de venda, os ingressos confirmados são estornados
e os pendentes são cancelados.</p>
<form method="post" action="${managementPath(event.id)}/cancel">
<label><input type="checkbox" name="confirm" value="yes" required>
Entendo que o cancelamento não pode ser desfeito</label>
<button>Cancelar evento</button>
</form>`;
}

function formValues(event: EventRecord): EventFormValues {
  return {
    name: event.name,
    startsAt: toLocalInput(event.startsAt),
    venue: event.venue,
    capacity: String(event.capacity),
    price: (event.priceCents / 100).toFixed(2).replace(".", ","),
  };
}
