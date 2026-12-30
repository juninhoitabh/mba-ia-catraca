import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { test } from "node:test";
import { inTransaction } from "../src/db/database.ts";
import { findEventOnSale, lockEvent, updateEvent } from "../src/events/events.ts";
import { simulatedGateway } from "../src/sales/gateway.ts";
import { settleNextPayment, startSettlementWorker } from "../src/sales/settlement.ts";
import { purchaseTicket, type PurchaseResult } from "../src/sales/tickets.ts";
import { createDraft, createPublished, eventForm, inDays } from "./support/events.ts";
import { deliverGatewayResponses } from "./support/payments.ts";
import { Browser, demoParticipant, organizerA, startTestApp } from "./support/test-app.ts";

const approvedCard = "4000000000000001";
const declinedCard = "4000000000000002";

const { app, db } = await startTestApp();
const organizer = await new Browser(app).signIn(organizerA);
const participant = await new Browser(app).signIn(demoParticipant);

const buy = (eventId: string, cardNumber = approvedCard, buyer = participant) =>
  buyer.post(`/events/${eventId}/purchases`, { cardNumber });

const buyDirectly = (eventId: string) =>
  purchaseTicket(db, simulatedGateway, {
    eventId,
    participantId: null,
    buyerEmail: "ana@example.com",
    cardNumber: approvedCard,
  });

const countResults = (purchases: PurchaseResult[], result: PurchaseResult["result"]) =>
  purchases.filter((purchase) => purchase.result === result).length;

async function ticketsOf(eventId: string) {
  const { rows } = await db.query(
    "SELECT id, code, status, price_cents FROM tickets WHERE event_id = $1 ORDER BY created_at",
    [eventId],
  );
  return rows;
}

const seatsOf = async (eventId: string) => (await findEventOnSale(db, eventId))?.availableSeats;

async function waitForBlockedQueries(count: number) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const { rows } = await db.query(
      `SELECT count(*)::integer AS blocked FROM pg_stat_activity
       WHERE datname = current_database() AND wait_event_type = 'Lock'`,
    );
    if (rows[0].blocked >= count) return;
    await sleep(10);
  }
  throw new Error(`Expected ${count} queries waiting for a lock`);
}

test("the storefront shows only published events, without login", async () => {
  const draft = await createDraft(organizer, { name: "Rascunho" });
  await createPublished(organizer, { name: "Publicado" });
  const cancelled = await createPublished(organizer, { name: "Desmarcado" });
  await db.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [cancelled]);

  const storefront = await new Browser(app).get("/");
  assert.match(storefront.body, /Publicado/);
  assert.ok(!/Rascunho|Desmarcado/.test(storefront.body));

  for (const id of [draft, cancelled, "evt_unknown"]) {
    assert.equal((await participant.get(`/events/${id}`)).statusCode, 404);
    assert.equal((await buy(id)).statusCode, 404);
    assert.deepEqual(await ticketsOf(id), []);
  }
});

test("a purchase is pending, holds a seat and is confirmed by the gateway", async () => {
  const id = await createPublished(organizer, { name: "Show da Bia" });
  const buyer = new Browser(app);
  await buyer.post("/signup", {
    name: "Bia",
    email: "bia@example.com",
    password: "segredo-da-bia",
  });

  const response = await buy(id, approvedCard, buyer);
  assert.equal(response.statusCode, 303);
  assert.equal(response.headers.location, "/tickets");
  assert.equal(await seatsOf(id), 1);

  const [ticket] = await ticketsOf(id);
  assert.match(ticket.code, /^[A-Z2-9]{8}$/);
  const pendingPage = (await buyer.get("/tickets")).body;
  assert.match(pendingPage, /Show da Bia/);
  assert.match(pendingPage, /pendente/);
  assert.ok(pendingPage.includes(ticket.code));

  await deliverGatewayResponses(db);
  assert.match((await buyer.get("/tickets")).body, /confirmado/);
  assert.equal(await seatsOf(id), 1);
  assert.ok(!(await participant.get("/tickets")).body.includes(ticket.code));
});

test("a declined purchase releases the seat", async () => {
  const id = await createPublished(organizer, { capacity: "1" });
  await buy(id, declinedCard);
  assert.equal(await seatsOf(id), 0);

  await deliverGatewayResponses(db);
  assert.equal((await ticketsOf(id))[0].status, "declined");
  assert.equal(await seatsOf(id), 1);
});

for (const card of ["", "123", "40000000000000011", "400000000000000a", "4000 0000 0000 0001"]) {
  test(`card "${card}" is rejected before creating a ticket`, async () => {
    const id = await createPublished(organizer);
    const response = await buy(id, card);
    assert.equal(response.statusCode, 422);
    assert.match(response.body, /16 dígitos/);
    assert.deepEqual(await ticketsOf(id), []);
  });
}

test("a sold-out event says so instead of selling and when a purchase is tried", async () => {
  const id = await createPublished(organizer, { capacity: "1" });
  await buy(id);

  const page = await participant.get(`/events/${id}`);
  assert.match(page.body, /Ingressos esgotados/);
  assert.ok(!page.body.includes("cardNumber"));
  assert.match((await participant.get("/")).body, /Ingressos esgotados/);

  const attempt = await buy(id);
  assert.equal(attempt.statusCode, 409);
  assert.match(attempt.body, /Ingressos esgotados/);
  assert.equal((await ticketsOf(id)).length, 1);
});

test("only participants buy", async () => {
  const id = await createPublished(organizer);
  const visitor = await buy(id, approvedCard, new Browser(app));
  assert.equal(visitor.statusCode, 303);
  assert.equal(visitor.headers.location, "/login");
  assert.equal((await buy(id, approvedCard, organizer)).statusCode, 403);
  assert.deepEqual(await ticketsOf(id), []);
});

test("simultaneous purchases never exceed the capacity", async () => {
  for (let round = 0; round < 5; round++) {
    const id = await createPublished(organizer, { capacity: "5" });
    const responses = await Promise.all(Array.from({ length: 30 }, () => buy(id)));
    const statuses = responses.map((response) => response.statusCode);
    assert.equal(statuses.filter((status) => status === 303).length, 5);
    assert.equal(statuses.filter((status) => status === 409).length, 25);
    const tickets = await ticketsOf(id);
    assert.equal(tickets.length, 5);
    assert.equal(new Set(tickets.map((ticket) => ticket.code)).size, 5);
  }
});

test("purchases that waited for the event see the sales made before them", async () => {
  const id = await createPublished(organizer, { capacity: "1" });
  let purchases: Promise<PurchaseResult[]> | undefined;
  await inTransaction(db, async (tx) => {
    await lockEvent(tx, id);
    purchases = Promise.all([buyDirectly(id), buyDirectly(id), buyDirectly(id)]);
    await waitForBlockedQueries(3);
  });
  const results = (await purchases) ?? [];
  assert.equal(countResults(results, "purchased"), 1);
  assert.equal(countResults(results, "sold_out"), 2);
});

test("the capacity cannot go below the occupied seats, pending ones included", async () => {
  const id = await createPublished(organizer, { capacity: "3" });
  await buy(id);
  await deliverGatewayResponses(db);
  await buy(id);

  const edit = (capacity: string) =>
    organizer.post(`/organizer/events/${id}`, eventForm({ capacity }));
  const rejected = await edit("1");
  assert.equal(rejected.statusCode, 422);
  assert.match(rejected.body, /A lotação não pode ficar abaixo das vagas ocupadas\./);
  assert.equal(await seatsOf(id), 1);

  assert.equal((await edit("2")).statusCode, 303);
  assert.equal(await seatsOf(id), 0);
  assert.equal((await edit("4")).statusCode, 303);
  assert.equal(await seatsOf(id), 2);
});

async function eventEdit(id: string, changes: { capacity: number; priceCents: number }) {
  const { rows } = await db.query("SELECT organizer_id FROM events WHERE id = $1", [id]);
  const details = { name: "Editado", venue: "Bar", startsAt: new Date(`${inDays(10)}:00-03:00`) };
  return updateEvent(db, id, rows[0].organizer_id, { ...details, ...changes });
}

/** Queues the operations behind a held event lock, so they run in the given order. */
async function runInLockOrder<First, Second>(
  eventId: string,
  first: () => Promise<First>,
  second: () => Promise<Second>,
): Promise<[First, Second]> {
  return inTransaction(db, async (tx) => {
    await lockEvent(tx, eventId);
    const firstResult = first();
    await waitForBlockedQueries(1);
    const secondResult = second();
    await waitForBlockedQueries(2);
    return { results: Promise.all([firstResult, secondResult]) };
  }).then(({ results }) => results);
}

test("a capacity cut that waits for a purchase counts the seat it took", async () => {
  const id = await createPublished(organizer, { capacity: "3" });
  await buyDirectly(id);
  const [purchase, edit] = await runInLockOrder(
    id,
    () => buyDirectly(id),
    () => eventEdit(id, { capacity: 1, priceCents: 1000 }),
  );
  assert.equal(purchase.result, "purchased");
  assert.equal(edit, "capacity_below_occupied");
  assert.equal(await seatsOf(id), 1);
});

test("a purchase that waits for an edit uses the new capacity and the new price", async () => {
  const id = await createPublished(organizer, { capacity: "3", price: "100,00" });
  await buyDirectly(id);
  const [cut, refused] = await runInLockOrder(
    id,
    () => eventEdit(id, { capacity: 1, priceCents: 15000 }),
    () => buyDirectly(id),
  );
  assert.equal(cut, "done");
  assert.equal(refused.result, "sold_out");

  const [raise, purchase] = await runInLockOrder(
    id,
    () => eventEdit(id, { capacity: 2, priceCents: 20000 }),
    () => buyDirectly(id),
  );
  assert.equal(raise, "done");
  assert.equal(purchase.result, "purchased");
  assert.deepEqual(
    (await ticketsOf(id)).map((ticket) => ticket.price_cents),
    [10000, 20000],
  );
});

test("a price change only affects later purchases", async () => {
  const id = await createPublished(organizer, { capacity: "2", price: "100,00" });
  await buy(id);
  await organizer.post(`/organizer/events/${id}`, eventForm({ price: "150,00" }));
  await buy(id);
  assert.deepEqual(
    (await ticketsOf(id)).map((ticket) => ticket.price_cents),
    [10000, 15000],
  );
});

test("a late response does not change a ticket that is no longer pending", async () => {
  const id = await createPublished(organizer);
  await buy(id);
  await db.query("UPDATE tickets SET status = 'cancelled' WHERE event_id = $1", [id]);
  await deliverGatewayResponses(db);
  assert.equal((await ticketsOf(id))[0].status, "cancelled");
  assert.equal(await settleNextPayment(db), false);
});

test("several workers process each response once", async () => {
  const id = await createPublished(organizer, { capacity: "20" });
  await Promise.all(Array.from({ length: 20 }, () => buyDirectly(id)));
  await db.query("UPDATE payments SET responds_at = now() WHERE settled_at IS NULL");

  const processed = await Promise.all(Array.from({ length: 30 }, () => settleNextPayment(db)));
  while (await settleNextPayment(db)) processed.push(true);
  assert.equal(processed.filter(Boolean).length, 20);
  assert.ok((await ticketsOf(id)).every((ticket) => ticket.status === "confirmed"));
});

test("a worker started later processes the responses that were waiting", async () => {
  const id = await createPublished(organizer);
  await buy(id);
  await db.query("UPDATE payments SET responds_at = now() WHERE settled_at IS NULL");

  const stop = startSettlementWorker(db);
  try {
    for (let attempt = 0; attempt < 100; attempt++) {
      if ((await ticketsOf(id))[0].status !== "pending") break;
      await sleep(20);
    }
  } finally {
    await stop();
  }
  assert.equal((await ticketsOf(id))[0].status, "confirmed");
});

for (const [ending, outcome, min, max] of [
  ["0001", "approved", 2_000, 5_000],
  ["0002", "declined", 2_000, 5_000],
  ["0003", "approved", 30_000, 40_000],
  ["0004", "declined", 30_000, 40_000],
  ["9999", "declined", 2_000, 5_000],
] as const) {
  test(`the simulated gateway answers ${outcome} to a card ending in ${ending}`, () => {
    for (let sample = 0; sample < 500; sample++) {
      const response = simulatedGateway.charge(`400000000000${ending}`);
      assert.equal(response.outcome, outcome);
      assert.ok(response.delayMs >= min && response.delayMs <= max);
    }
  });
}
