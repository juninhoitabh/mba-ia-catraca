import assert from "node:assert/strict";
import { test } from "node:test";
import { cancelEvent } from "../src/cancellation/cancellation.ts";
import { inTransaction } from "../src/db/database.ts";
import { availableSeats } from "../src/events/availability.ts";
import { simulatedGateway, type PaymentGateway } from "../src/sales/gateway.ts";
import { settleNextPayment } from "../src/sales/settlement.ts";
import { createDraft, createPublished, eventForm } from "./support/events.ts";
import { runInLockOrder, waitForBlockedQueries } from "./support/locks.ts";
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
const participant = await new Browser(app).signIn(demoParticipant);

const immediateGateway: PaymentGateway = {
  charge: (cardNumber) => ({ ...simulatedGateway.charge(cardNumber), delayMs: 0 }),
};

const cancel = (id: string, browser = organizer, form: Record<string, string> = { confirm: "yes" }) =>
  browser.post(`/organizer/events/${id}/cancel`, form);

async function storedEvent(id: string) {
  const { rows } = await db.query("SELECT * FROM events WHERE id = $1", [id]);
  return rows[0];
}

async function cancelDirectly(id: string) {
  return cancelEvent(db, id, (await storedEvent(id)).organizer_id);
}

const statusesOf = async (id: string) =>
  (await ticketsOf(db, id)).map((ticket) => ticket.status);

test("the owner cancels a published event on the management page", async () => {
  const id = await createPublished(organizer);
  const before = await organizer.get(`/organizer/events/${id}`);
  assert.ok(before.body.includes(`action="/organizer/events/${id}/cancel"`));
  assert.match(before.body, /irreversível/);
  assert.match(before.body, /type="checkbox" name="confirm" value="yes"/);

  const response = await cancel(id);
  assert.equal(response.statusCode, 303);
  assert.equal(response.headers.location, `/organizer/events/${id}`);

  const page = (await organizer.get(`/organizer/events/${id}`)).body;
  assert.match(page, /Status: <strong>cancelado<\/strong>/);
  assert.deepEqual(page.match(/action="\/organizer[^"]*"/g), [
    `action="/organizer/events/${id}/check-in"`,
  ]);
});

test("a draft offers no cancellation, refuses it and can still be published", async () => {
  const id = await createDraft(organizer);
  assert.ok(!(await organizer.get(`/organizer/events/${id}`)).body.includes("/cancel"));

  const response = await cancel(id);
  assert.equal(response.statusCode, 409);
  assert.match(response.body, /rascunho não pode ser cancelado/);
  assert.equal((await storedEvent(id)).status, "draft");
  assert.equal((await organizer.post(`/organizer/events/${id}/publish`)).statusCode, 303);
});

for (const form of [{}, { confirm: "" }, { confirm: "no" }] as Record<string, string>[]) {
  test(`cancelling with ${JSON.stringify(form)} asks for the confirmation`, async () => {
    const id = await createPublished(organizer);
    await buyDirectly(db, id);
    const response = await cancel(id, organizer, form);
    assert.equal(response.statusCode, 422);
    assert.match(response.body, /role="alert">Marque a caixa/);
    assert.ok(response.body.includes(`action="/organizer/events/${id}/cancel"`));
    assert.equal((await storedEvent(id)).status, "published");
    assert.deepEqual(await statusesOf(id), ["pending"]);
  });
}

test("only the owner cancels an event", async () => {
  const id = await createPublished(organizer, { name: "Segredo de A" });
  const otherOrganizer = await new Browser(app).signIn(organizerB);
  for (const [browser, status] of [
    [otherOrganizer, 404],
    [participant, 403],
    [new Browser(app), 303],
  ] as const) {
    for (const form of [{ confirm: "yes" }, {}] as Record<string, string>[]) {
      const response = await cancel(id, browser, form);
      assert.equal(response.statusCode, status);
      assert.ok(!response.body.includes("Segredo de A"));
      if (status === 303) assert.equal(response.headers.location, "/login");
    }
  }
  assert.equal((await cancel("evt_unknown")).statusCode, 404);
  assert.equal((await storedEvent(id)).status, "published");
});

test("a cancelled event cannot be edited, published or cancelled again", async () => {
  const id = await createPublished(organizer);
  await buyDirectly(db, id);
  await cancel(id);
  const event = await storedEvent(id);
  const tickets = await ticketsOf(db, id);

  const url = `/organizer/events/${id}`;
  for (const response of [
    await organizer.post(url, eventForm({ name: "Outro nome" })),
    await organizer.post(`${url}/publish`),
    await cancel(id),
  ]) {
    assert.equal(response.statusCode, 409);
    assert.match(response.body, /foi cancelado e não pode ser alterado/);
  }
  assert.deepEqual(await storedEvent(id), event);
  assert.deepEqual(await ticketsOf(db, id), tickets);
});

test("cancelling refunds confirmed tickets, cancels pending ones and keeps the others", async () => {
  const id = await createPublished(organizer, { capacity: "5" });
  const otherEvent = await createPublished(organizer);
  await buyDirectly(db, id);
  await buyDirectly(db, id);
  await buyDirectly(db, id, declinedCard);
  await buyDirectly(db, otherEvent);
  await deliverGatewayResponses(db);
  const [checkedIn] = await ticketsOf(db, id);
  await db.query("UPDATE tickets SET checked_in_at = now() WHERE id = $1", [checkedIn.id]);
  await buyDirectly(db, id);
  const before = await ticketsOf(db, id);
  assert.equal(await availableSeats(db, id), 2);

  assert.equal((await cancel(id)).statusCode, 303);
  const expected = ["refunded", "refunded", "declined", "cancelled"];
  assert.deepEqual(
    await ticketsOf(db, id),
    before.map((ticket, index) => ({ ...ticket, status: expected[index] })),
  );
  assert.ok(before[0].checked_in_at);
  assert.equal(await availableSeats(db, id), 0);
  assert.deepEqual(await statusesOf(otherEvent), ["confirmed"]);
});

test("a cancelled event leaves the storefront and its buyer sees what happened", async () => {
  const id = await createPublished(organizer, { name: "Show Desmarcado" });
  const buy = () => participant.post(`/events/${id}/purchases`, { cardNumber: approvedCard });
  await buy();
  await deliverGatewayResponses(db);
  await buy();
  await cancel(id);

  assert.ok(!(await participant.get("/")).body.includes("Show Desmarcado"));
  assert.equal((await participant.get(`/events/${id}`)).statusCode, 404);
  assert.equal((await buy()).statusCode, 404);
  assert.equal((await ticketsOf(db, id)).length, 2);

  const tickets = (await participant.get("/tickets")).body;
  assert.match(tickets, /<td>estornado<\/td>/);
  assert.match(tickets, /<td>cancelado<\/td>/);
});

for (const [outcome, card, settledFirst] of [
  ["approval", approvedCard, "refunded"],
  ["refusal", declinedCard, "declined"],
] as const) {
  test(`a gateway ${outcome} settled before the cancellation ends as ${settledFirst}`, async () => {
    const id = await createPublished(organizer);
    await buyDirectly(db, id, card);
    await deliverGatewayResponses(db);
    await cancel(id);
    assert.deepEqual(await statusesOf(id), [settledFirst]);
  });

  test(`a gateway ${outcome} due but not settled before the cancellation has no effect`, async () => {
    const id = await createPublished(organizer);
    await buyDirectly(db, id, card, immediateGateway);
    await cancel(id);
    assert.deepEqual(await statusesOf(id), ["cancelled"]);

    await deliverGatewayResponses(db);
    assert.deepEqual(await statusesOf(id), ["cancelled"]);
  });
}

test("a purchase that waits for the cancellation is refused", async () => {
  const id = await createPublished(organizer);
  const [cancellation, purchase] = await runInLockOrder(
    db,
    id,
    () => cancelDirectly(id),
    () => buyDirectly(db, id),
  );
  assert.equal(cancellation, "done");
  assert.equal(purchase.result, "event_not_available");
  assert.deepEqual(await ticketsOf(db, id), []);
});

test("a cancellation that waits for a purchase reaches its ticket", async () => {
  const id = await createPublished(organizer);
  const [purchase, cancellation] = await runInLockOrder(
    db,
    id,
    () => buyDirectly(db, id),
    () => cancelDirectly(id),
  );
  assert.equal(purchase.result, "purchased");
  assert.equal(cancellation, "done");
  assert.deepEqual(await statusesOf(id), ["cancelled"]);
});

test("a cancellation that waits for a confirmation in progress refunds the ticket", async () => {
  const id = await createPublished(organizer);
  await buyDirectly(db, id);
  let cancellation: ReturnType<typeof cancelDirectly> | undefined;
  await inTransaction(db, async (tx) => {
    await tx.query("UPDATE tickets SET status = 'confirmed' WHERE event_id = $1", [id]);
    cancellation = cancelDirectly(id);
    await waitForBlockedQueries(db, 1);
  });
  assert.equal(await cancellation, "done");
  assert.deepEqual(await statusesOf(id), ["refunded"]);
});

test("only one of two simultaneous cancellations is accepted", async () => {
  const id = await createPublished(organizer);
  const results = await runInLockOrder(
    db,
    id,
    () => cancelDirectly(id),
    () => cancelDirectly(id),
  );
  assert.deepEqual(results, ["done", "event_cancelled"]);
});

test("purchases, settlements and a cancellation at the same time leave no active ticket", async () => {
  for (let round = 0; round < 10; round++) {
    const id = await createPublished(organizer, { capacity: "40" });
    const buy = (_: unknown, index: number) =>
      buyDirectly(db, id, index % 2 ? approvedCard : declinedCard, immediateGateway);
    const settle = () => settleNextPayment(db);
    const earlier = await Promise.all(Array.from({ length: 10 }, buy));

    const [firstPurchases, , cancellation, , lastPurchases] = await Promise.all([
      Promise.all(Array.from({ length: 10 }, buy)),
      Promise.all(Array.from({ length: 10 }, settle)),
      cancelDirectly(id),
      Promise.all(Array.from({ length: 10 }, settle)),
      Promise.all(Array.from({ length: 10 }, buy)),
    ]);
    assert.equal(cancellation, "done");

    const purchases = [...earlier, ...firstPurchases, ...lastPurchases];
    const sold = purchases.filter(({ result }) => result === "purchased");
    const refused = purchases.filter(({ result }) => result === "event_not_available");
    assert.equal(sold.length + refused.length, purchases.length);

    const statuses = await statusesOf(id);
    assert.equal(statuses.length, sold.length);
    assert.ok(!statuses.includes("pending") && !statuses.includes("confirmed"));

    await deliverGatewayResponses(db);
    assert.deepEqual(await statusesOf(id), statuses);
    assert.equal((await buyDirectly(db, id)).result, "event_not_available");
  }
});

test("the partner API stops selling a cancelled event and shows what happened to its tickets", async () => {
  const id = await createPublished(organizer, { capacity: "5" });
  const headers = { "x-api-key": partnerApiKey };
  const buy = (cardNumber: string) =>
    app.inject({
      method: "POST",
      url: `/api/partner/events/${id}/purchases`,
      headers,
      payload: { buyerEmail: "ana@example.com", cardNumber },
    });
  const statusOf = async (ticketId: string) =>
    (await app.inject({ url: `/api/partner/tickets/${ticketId}`, headers })).json().status;

  const confirmed = (await buy(approvedCard)).json().ticketId;
  await deliverGatewayResponses(db);
  const awaitingApproval = (await buy(approvedCard)).json().ticketId;
  const awaitingRefusal = (await buy(declinedCard)).json().ticketId;
  await cancel(id);

  const listed = (await app.inject({ url: "/api/partner/events", headers })).json();
  assert.ok(!listed.some((event: { id: string }) => event.id === id));
  const refused = await buy(approvedCard);
  assert.equal(refused.statusCode, 404);
  assert.deepEqual(refused.json(), { error: "event_not_available" });

  const expectStatuses = async () => {
    assert.equal(await statusOf(confirmed), "refunded");
    assert.equal(await statusOf(awaitingApproval), "cancelled");
    assert.equal(await statusOf(awaitingRefusal), "cancelled");
  };
  await expectStatuses();
  await deliverGatewayResponses(db);
  await expectStatuses();
});
