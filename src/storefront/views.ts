import type { Account } from "../accounts/accounts.ts";
import type { EventOnSale } from "../events/events.ts";
import type { ParticipantTicket, TicketStatus } from "../sales/tickets.ts";
import { formatDateTime, formatMoney } from "../web/format.ts";
import { html, type Html } from "../web/html.ts";
import { alert } from "../web/page.ts";

export const soldOutMessage = "Ingressos esgotados";

const statusLabels: Record<TicketStatus, string> = {
  pending: "pendente",
  confirmed: "confirmado",
  declined: "recusado",
  cancelled: "cancelado",
  refunded: "estornado",
};

export function storefrontView(events: EventOnSale[]): Html {
  if (events.length === 0) return html`<p>Nenhum evento à venda.</p>`;
  return html`${events.map(
    (event) => html`<article>
<h2><a href="/events/${event.id}">${event.name}</a></h2>
${eventSummary(event)}
</article>`,
  )}`;
}

export function eventView(event: EventOnSale, account: Account | null, error?: string): Html {
  return html`${alert(error)}
${eventSummary(event)}
${event.availableSeats > 0 ? purchaseView(event, account) : null}`;
}

function eventSummary(event: EventOnSale): Html {
  const seats =
    event.availableSeats > 0 ? `Vagas disponíveis: ${event.availableSeats}` : soldOutMessage;
  return html`<p>${formatDateTime(event.startsAt)}, ${event.venue}</p>
<p>${formatMoney(event.priceCents)}. <strong>${seats}</strong></p>`;
}

function purchaseView(event: EventOnSale, account: Account | null): Html {
  if (!account) {
    const next = encodeURIComponent(`/events/${event.id}`);
    return html`<p><a href="/login?next=${next}">Entre para comprar</a></p>`;
  }
  if (account.role !== "participant") {
    return html`<p>A compra é exclusiva de participantes.</p>`;
  }
  return html`<h2>Comprar um ingresso</h2>
<form method="post" action="/events/${event.id}/purchases">
<label>Número do cartão (16 dígitos)
<input name="cardNumber" inputmode="numeric" pattern="[0-9]{16}" maxlength="16" autocomplete="off" required></label>
<button>Comprar</button>
</form>`;
}

export function ticketListView(tickets: ParticipantTicket[]): Html {
  if (tickets.length === 0) return html`<p>Você ainda não comprou ingressos.</p>`;
  const rows = tickets.map(
    (ticket) => html`<tr>
<td>${ticket.eventName}<br>${formatDateTime(ticket.startsAt)}</td>
<td>${statusLabels[ticket.status]}</td>
<td><code>${ticket.code}</code></td>
</tr>`,
  );
  return html`<table>
<thead><tr><th>Evento</th><th>Status</th><th>Código</th></tr></thead>
<tbody>${rows}</tbody>
</table>`;
}
