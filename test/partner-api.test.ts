import assert from "node:assert/strict";
import { test } from "node:test";
import type { LightMyRequestResponse } from "fastify";
import { buildApp } from "../src/app.ts";
import { connect } from "../src/db/database.ts";
import { simulatedGateway } from "../src/sales/gateway.ts";
import { createDraft, createPublished } from "./support/events.ts";
import { deliverGatewayResponses } from "./support/payments.ts";
import {
  Browser,
  demoParticipant,
  organizerA,
  partnerApiKey,
  startTestApp,
} from "./support/test-app.ts";

const approvedCard = "4000000000000001";
const declinedCard = "4000000000000002";
const validPurchase = { buyerEmail: "ana@example.com", cardNumber: approvedCard };

const { app, db } = await startTestApp();
const organizer = await new Browser(app).signIn(organizerA);
const participant = await new Browser(app).signIn(demoParticipant);

const authorized = { "x-api-key": partnerApiKey };
const json = { "content-type": "application/json" };

const get = (path: string) => app.inject({ url: `/api/partner${path}`, headers: authorized });

const post = (eventId: string, payload?: string, headers: Record<string, string> = json) =>
  app.inject({
    method: "POST",
    url: `/api/partner/events/${eventId}/purchases`,
    headers: { ...authorized, ...headers },
    payload,
  });

const buy = (eventId: string, overrides: Record<string, unknown> = {}) =>
  post(eventId, JSON.stringify({ ...validPurchase, ...overrides }));

const buyOnStorefront = (eventId: string, cardNumber = approvedCard) =>
  participant.post(`/events/${eventId}/purchases`, { cardNumber });

function assertError(response: LightMyRequestResponse, status: number, error: string) {
  assert.equal(response.statusCode, status);
  assert.match(String(response.headers["content-type"]), /^application\/json/);
  assert.deepEqual(response.json(), { error });
}

async function listedEvent(id: string) {
  const response = await get("/events");
  assert.equal(response.statusCode, 200);
  return response.json<{ id: string; availableSeats: number }[]>().find((event) => event.id === id);
}

const seatsOf = async (id: string) => (await listedEvent(id))?.availableSeats;

async function ticketsOf(eventId: string) {
  const { rows } = await db.query("SELECT * FROM tickets WHERE event_id = $1", [eventId]);
  return rows;
}

const countStatus = (responses: LightMyRequestResponse[], status: number) =>
  responses.filter((response) => response.statusCode === status).length;

const invalidKeys: Record<string, Record<string, string>> = {
  "no key": {},
  "an empty key": { "x-api-key": "" },
  "a wrong key": { "x-api-key": "wrong" },
  "a wrong key of the same length": { "x-api-key": partnerApiKey.replace("t", "x") },
};

for (const [description, headers] of Object.entries(invalidKeys)) {
  test(`${description} is unauthorized before any other check`, async () => {
    for (const path of ["/events", "/tickets/tkt_unknown", "/tickets/%00", "/tickets/%zz", "/nope", ""]) {
      const response = await app.inject({ url: `/api/partner${path}`, headers });
      assertError(response, 401, "unauthorized");
    }
    for (const eventId of ["evt_unknown", "%00", "%zz"]) {
      const response = await app.inject({
        method: "POST",
        url: `/api/partner/events/${eventId}/purchases`,
        headers: { ...json, ...headers },
        payload: "{",
      });
      assertError(response, 401, "unauthorized");
    }
  });
}

test("an unknown route of the API answers in JSON", async () => {
  assertError(await get("/nope"), 404, "not_found");
});

test("the list has only events on sale, with the published price and capacity", async () => {
  const id = await createDraft(organizer, {
    name: "Show da Bia",
    startsAt: "2090-01-05T21:00",
    capacity: "7",
    price: "123,45",
  });
  assert.equal(await listedEvent(id), undefined);

  await organizer.post(`/organizer/events/${id}/publish`);
  assert.deepEqual(await listedEvent(id), {
    id,
    name: "Show da Bia",
    startsAt: "2090-01-05T21:00:00-03:00",
    priceCents: 12345,
    availableSeats: 7,
  });

  await db.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [id]);
  assert.equal(await listedEvent(id), undefined);
});

test("a purchase is pending until the gateway answers and can be consulted", async () => {
  const id = await createPublished(organizer, { capacity: "2" });
  const response = await buy(id);
  assert.equal(response.statusCode, 202);
  const { ticketId, code } = response.json();
  const [ticket] = await ticketsOf(id);
  assert.deepEqual(response.json(), { ticketId: ticket.id, code: ticket.code, status: "pending" });
  assert.equal(await seatsOf(id), 1);

  const consulted = { ticketId, code, eventId: id, checkedIn: false };
  const pending = await get(`/tickets/${ticketId}`);
  assert.equal(pending.statusCode, 200);
  assert.deepEqual(pending.json(), { ...consulted, status: "pending" });

  await deliverGatewayResponses(db);
  assert.deepEqual((await get(`/tickets/${ticketId}`)).json(), {
    ...consulted,
    status: "confirmed",
  });

  await db.query("UPDATE tickets SET checked_in_at = now() WHERE id = $1", [ticketId]);
  assert.equal((await get(`/tickets/${ticketId}`)).json().checkedIn, true);
});

test("a ticket that does not exist is not found", async () => {
  for (const id of ["tkt_unknown", "%00", "%zz", "%ff", "x".repeat(500)]) {
    assertError(await get(`/tickets/${id}`), 404, "ticket_not_found");
  }
});

const invalidBodies: Record<string, [payload?: string, headers?: Record<string, string>]> = {
  "no body": [undefined, {}],
  "an empty JSON body": [""],
  "malformed JSON": ["{"],
  "null": ["null"],
  "an array": ["[]"],
  "an empty object": ["{}"],
  "an unsupported content type": [JSON.stringify(validPurchase), { "content-type": "text/csv" }],
  "JSON sent as text": [JSON.stringify(validPurchase), { "content-type": "text/plain" }],
  "a form": [
    new URLSearchParams(validPurchase).toString(),
    { "content-type": "application/x-www-form-urlencoded" },
  ],
  ...Object.fromEntries(
    Object.entries({
      "no e-mail": { buyerEmail: undefined },
      "a malformed e-mail": { buyerEmail: "ana@" },
      "an e-mail with a NUL character": { buyerEmail: "a\0na@example.com" },
      "an e-mail of another type": { buyerEmail: ["ana@example.com"] },
      "no card": { cardNumber: undefined },
      "a short card": { cardNumber: "123" },
      "a numeric card": { cardNumber: Number(approvedCard) },
      "a card with a space": { cardNumber: ` ${approvedCard}` },
    }).map(([name, field]) => [name, [JSON.stringify({ ...validPurchase, ...field })]]),
  ),
};

for (const [description, [payload, headers]] of Object.entries(invalidBodies)) {
  test(`a purchase with ${description} is invalid whatever the event`, async () => {
    const available = await createPublished(organizer, { capacity: "1" });
    const soldOut = await createPublished(organizer, { capacity: "1" });
    await buy(soldOut);
    for (const id of [available, soldOut, "evt_unknown", "%00", "%zz"]) {
      assertError(await post(id, payload, headers), 422, "invalid_request");
    }
    assert.deepEqual(await ticketsOf(available), []);
  });
}

test("only events on sale can be bought", async () => {
  const draft = await createDraft(organizer);
  const cancelled = await createPublished(organizer);
  await db.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [cancelled]);
  for (const id of [draft, cancelled, "evt_unknown", "%00", "%zz", "x".repeat(500)]) {
    assertError(await buy(id), 404, "event_not_available");
  }
  assert.deepEqual([...(await ticketsOf(draft)), ...(await ticketsOf(cancelled))], []);
});

test("the storefront and the API sell the same seats", async () => {
  const id = await createPublished(organizer, { capacity: "2" });
  assert.equal((await buyOnStorefront(id)).statusCode, 303);
  const [ticket] = await ticketsOf(id);
  assert.equal(await seatsOf(id), 1);
  assert.equal((await buy(id)).statusCode, 202);
  assert.equal(await seatsOf(id), 0);

  assertError(await buy(id), 409, "sold_out");
  assert.match((await buyOnStorefront(id)).body, /Ingressos esgotados/);
  assert.deepEqual((await get(`/tickets/${ticket.id}`)).json(), {
    ticketId: ticket.id,
    code: ticket.code,
    eventId: id,
    status: "pending",
    checkedIn: false,
  });
});

test("a declined purchase releases the seat in both channels", async () => {
  const id = await createPublished(organizer, { capacity: "1" });
  const { ticketId } = (await buy(id, { cardNumber: declinedCard })).json();
  assert.equal(await seatsOf(id), 0);

  await deliverGatewayResponses(db);
  assert.equal((await get(`/tickets/${ticketId}`)).json().status, "declined");
  assert.equal(await seatsOf(id), 1);
  assert.equal((await buyOnStorefront(id)).statusCode, 303);
});

test("a partner sale is not linked to the account with the same e-mail", async () => {
  const id = await createPublished(organizer);
  const { code } = (await buy(id, { buyerEmail: demoParticipant })).json();
  const [ticket] = await ticketsOf(id);
  assert.equal(ticket.buyer_email, demoParticipant);
  assert.equal(ticket.participant_id, null);
  assert.ok(!(await participant.get("/tickets")).body.includes(code));
});

test("a burst of 30 purchases sells exactly the 5 seats", async () => {
  for (let round = 0; round < 5; round++) {
    const id = await createPublished(organizer, { capacity: "5" });
    const responses = await Promise.all(Array.from({ length: 30 }, () => buy(id)));
    assert.equal(countStatus(responses, 202), 5);
    assert.equal(countStatus(responses, 409), 25);
    assert.equal((await ticketsOf(id)).length, 5);
  }
});

test("the storefront and the API never sell the last seat twice", async () => {
  for (let round = 0; round < 5; round++) {
    const id = await createPublished(organizer, { capacity: "1" });
    const responses = await Promise.all(
      Array.from({ length: 10 }, () => [buyOnStorefront(id), buy(id)]).flat(),
    );
    assert.equal(countStatus(responses, 303) + countStatus(responses, 202), 1);
    assert.equal(countStatus(responses, 409), 19);
    assert.equal((await ticketsOf(id)).length, 1);
  }
});

test("a product address that the database or the router cannot read is a not found page", async () => {
  for (const response of [
    await participant.get("/events/%00"),
    await buyOnStorefront("%00"),
    await organizer.get("/organizer/events/%00"),
    await participant.get("/events/%zz"),
  ]) {
    assert.equal(response.statusCode, 404);
    assert.match(String(response.headers["content-type"]), /^text\/html/);
    assert.match(response.body, /Página não encontrada/);
  }
});

test("an unexpected failure is an internal error in JSON", async () => {
  const unreachable = connect("postgres://127.0.0.1:1/unreachable");
  const broken = await buildApp({ db: unreachable, gateway: simulatedGateway, partnerApiKey });
  try {
    const response = await broken.inject({ url: "/api/partner/events", headers: authorized });
    assertError(response, 500, "internal_error");
  } finally {
    await broken.close();
    await unreachable.end();
  }
});
