import assert from "node:assert/strict";
import { test } from "node:test";
import { cancelEvent } from "../src/cancellation/cancellation.ts";
import { checkIn } from "../src/check-in/check-in.ts";
import { createPublished } from "./support/events.ts";
import { runInLockOrder } from "./support/locks.ts";
import { deliverGatewayResponses } from "./support/payments.ts";
import {
  Browser,
  demoParticipant,
  organizerA,
  organizerB,
  partnerApiKey,
  startTestApp,
} from "./support/test-app.ts";
import { approvedCard, buyDirectly, declinedCard, ticketsOf } from "./support/tickets.ts";

const { app, db } = await startTestApp();
const organizer = await new Browser(app).signIn(organizerA);
const otherOrganizer = await new Browser(app).signIn(organizerB);
const participant = await new Browser(app).signIn(demoParticipant);

const messages = [
  "Ingresso inválido para este evento",
  "Evento cancelado",
  "Ingresso não confirmado",
  "Ingresso já utilizado",
  "Entrada liberada",
];

/** Sends a code from the management page and returns the only check-in message shown. */
async function submit(eventId: string, code: string): Promise<string> {
  const response = await organizer.post(`/organizer/events/${eventId}/check-in`, { code });
  assert.equal(response.statusCode, 200);
  const shown = messages.filter((message) => response.body.includes(`>${message}</p>`));
  assert.equal(shown.length, 1);
  return shown[0];
}

async function sellConfirmed(eventId: string): Promise<{ id: string; code: string }> {
  const purchase = await buyDirectly(db, eventId);
  assert.ok(purchase.result === "purchased");
  await deliverGatewayResponses(db);
  return { id: purchase.ticketId, code: purchase.code };
}

const ownerOf = async (eventId: string) =>
  (await db.query("SELECT organizer_id FROM events WHERE id = $1", [eventId])).rows[0].organizer_id;

test("the code shown to the participant admits one entry once confirmed", async () => {
  const id = await createPublished(organizer);
  await participant.post(`/events/${id}/purchases`, { cardNumber: approvedCard });
  const code = /<code>([A-Z2-9]{8})<\/code>/.exec((await participant.get("/tickets")).body)?.[1];
  assert.ok(code);
  assert.ok(
    (await organizer.get(`/organizer/events/${id}`)).body.includes(
      `action="/organizer/events/${id}/check-in"`,
    ),
  );

  assert.equal(await submit(id, code), "Ingresso não confirmado");
  await deliverGatewayResponses(db);
  assert.equal(await submit(id, code), "Entrada liberada");
  const [admitted] = await ticketsOf(db, id);
  assert.ok(admitted.checked_in_at);
  assert.equal(admitted.status, "confirmed");

  assert.equal(await submit(id, code), "Ingresso já utilizado");
  assert.deepEqual(await ticketsOf(db, id), [admitted]);
});

test("a declined ticket does not enter", async () => {
  const id = await createPublished(organizer);
  await buyDirectly(db, id, declinedCard);
  await deliverGatewayResponses(db);
  const [ticket] = await ticketsOf(db, id);
  assert.equal(await submit(id, ticket.code), "Ingresso não confirmado");
  assert.equal((await ticketsOf(db, id))[0].checked_in_at, null);
});

test("an unknown code or a ticket of another event is invalid", async () => {
  const id = await createPublished(organizer);
  const sameOwner = await sellConfirmed(await createPublished(organizer));
  const otherOwner = await sellConfirmed(await createPublished(otherOrganizer));
  for (const code of ["ZZZZZZZZ", "", "Z\0", sameOwner.code, otherOwner.code]) {
    assert.equal(await submit(id, code), "Ingresso inválido para este evento");
  }
  const { rows } = await db.query("SELECT 1 FROM tickets WHERE id = ANY($1) AND checked_in_at IS NOT NULL", [
    [sameOwner.id, otherOwner.id],
  ]);
  assert.equal(rows.length, 0);
});

test("the typed code ignores case and surrounding spaces", async () => {
  const id = await createPublished(organizer);
  const { code } = await sellConfirmed(id);
  assert.equal(await submit(id, `  ${code.toLowerCase()} `), "Entrada liberada");
});

test("a ticket sold by a partner enters and the API reports it", async () => {
  const id = await createPublished(organizer);
  const headers = { "x-api-key": partnerApiKey };
  const purchase = await app.inject({
    method: "POST",
    url: `/api/partner/events/${id}/purchases`,
    headers,
    payload: { buyerEmail: "ana@example.com", cardNumber: approvedCard },
  });
  const { ticketId, code } = purchase.json();
  await deliverGatewayResponses(db);
  const consult = async () =>
    (await app.inject({ url: `/api/partner/tickets/${ticketId}`, headers })).json();
  assert.equal((await consult()).checkedIn, false);

  assert.equal(await submit(id, code), "Entrada liberada");
  assert.deepEqual(await consult(), {
    ticketId,
    code,
    eventId: id,
    status: "confirmed",
    checkedIn: true,
  });
});

test("no ticket enters a cancelled event, but an unknown code is still invalid", async () => {
  const id = await createPublished(organizer, { capacity: "3" });
  const used = await sellConfirmed(id);
  await submit(id, used.code);
  const unused = await sellConfirmed(id);
  await buyDirectly(db, id);
  await cancelEvent(db, id, await ownerOf(id));
  const before = await ticketsOf(db, id);

  for (const { code } of before) assert.equal(await submit(id, code), "Evento cancelado");
  assert.equal(await submit(id, "ZZZZZZZZ"), "Ingresso inválido para este evento");
  assert.deepEqual(await ticketsOf(db, id), before);
  assert.equal(before.find((ticket) => ticket.id === unused.id)?.status, "refunded");
});

test("only the owner checks tickets in", async () => {
  const id = await createPublished(organizer, { name: "Segredo de A" });
  const { code } = await sellConfirmed(id);
  for (const [browser, status] of [
    [otherOrganizer, 404],
    [participant, 403],
    [new Browser(app), 303],
  ] as const) {
    const response = await browser.post(`/organizer/events/${id}/check-in`, { code });
    assert.equal(response.statusCode, status);
    assert.ok(!response.body.includes("Segredo de A"));
  }
  assert.equal((await ticketsOf(db, id))[0].checked_in_at, null);
});

test("simultaneous check-ins of the same code admit a single entry", async () => {
  for (let round = 0; round < 5; round++) {
    const id = await createPublished(organizer);
    const { code } = await sellConfirmed(id);
    const results = await Promise.all(Array.from({ length: 10 }, () => submit(id, code)));
    assert.equal(results.filter((message) => message === "Entrada liberada").length, 1);
    assert.equal(results.filter((message) => message === "Ingresso já utilizado").length, 9);
  }
});

test("a check-in and a cancellation at the same time follow the order of the event lock", async () => {
  const cancelledFirst = await createPublished(organizer);
  const late = await sellConfirmed(cancelledFirst);
  const owner = await ownerOf(cancelledFirst);
  assert.deepEqual(
    await runInLockOrder(
      db,
      cancelledFirst,
      () => cancelEvent(db, cancelledFirst, owner),
      () => checkIn(db, cancelledFirst, owner, late.code),
    ),
    ["done", "event_cancelled"],
  );
  assert.equal((await ticketsOf(db, cancelledFirst))[0].checked_in_at, null);

  const checkedInFirst = await createPublished(organizer);
  const early = await sellConfirmed(checkedInFirst);
  assert.deepEqual(
    await runInLockOrder(
      db,
      checkedInFirst,
      () => checkIn(db, checkedInFirst, owner, early.code),
      () => cancelEvent(db, checkedInFirst, owner),
    ),
    ["admitted", "done"],
  );
  const [ticket] = await ticketsOf(db, checkedInFirst);
  assert.ok(ticket.checked_in_at);
  assert.equal(ticket.status, "refunded");
});
