import assert from "node:assert/strict";
import { test } from "node:test";
import { cancelEvent } from "../src/cancellation/cancellation.ts";
import { readDashboard } from "../src/dashboard/dashboard.ts";
import { inSnapshot } from "../src/db/database.ts";
import { findOwnedEvent } from "../src/events/events.ts";
import { createDraft, createPublished, eventForm } from "./support/events.ts";
import { deliverGatewayResponses } from "./support/payments.ts";
import {
  Browser,
  demoParticipant,
  organizerA,
  organizerB,
  partnerApiKey,
  startTestApp,
} from "./support/test-app.ts";
import { approvedCard, declinedCard, ticketsOf } from "./support/tickets.ts";

const { app, db } = await startTestApp();
const organizer = await new Browser(app).signIn(organizerA);
const participant = await new Browser(app).signIn(demoParticipant);

const buyOnStorefront = (id: string, cardNumber = approvedCard) =>
  participant.post(`/events/${id}/purchases`, { cardNumber });

const buyOnApi = (id: string, cardNumber = approvedCard) =>
  app.inject({
    method: "POST",
    url: `/api/partner/events/${id}/purchases`,
    headers: { "x-api-key": partnerApiKey },
    payload: { buyerEmail: "ana@example.com", cardNumber },
  });

async function assertDashboard(id: string, expected: string[]) {
  const { body } = await organizer.get(`/organizer/events/${id}`);
  const rows = [...body.matchAll(/<tr><th>(.*?)<\/th><td>(.*?)<\/td><\/tr>/g)];
  assert.deepEqual(
    rows.map(([, label, value]) => `${label}: ${value}`),
    ["Confirmados", "Pendentes", "Check-ins", "Vagas disponíveis", "Receita", "Estornados"].map(
      (label, index) => `${label}: ${expected[index]}`,
    ),
  );
}

test("an event without sales shows zeros and every seat, as draft and as published", async () => {
  const id = await createDraft(organizer, { capacity: "5" });
  const empty = ["0", "0", "0", "5", "R$ 0,00", "0"];
  await assertDashboard(id, empty);
  await organizer.post(`/organizer/events/${id}/publish`);
  await assertDashboard(id, empty);
});

test("pending tickets hold seats without revenue, and declined ones count for nothing", async () => {
  const id = await createPublished(organizer, { capacity: "5" });
  await buyOnStorefront(id);
  await buyOnApi(id, declinedCard);
  await assertDashboard(id, ["0", "2", "0", "3", "R$ 0,00", "0"]);
  await deliverGatewayResponses(db);
  await buyOnApi(id);
  await assertDashboard(id, ["1", "1", "0", "3", "R$ 100,00", "0"]);
});

test("both channels add up, each sale at the price of its moment", async () => {
  const id = await createPublished(organizer, { capacity: "2", price: "100,00" });
  await buyOnStorefront(id);
  await buyOnApi(id);
  await organizer.post(
    `/organizer/events/${id}`,
    eventForm({ capacity: "4", price: "150,00" }),
  );
  await buyOnApi(id);
  await deliverGatewayResponses(db);
  await assertDashboard(id, ["3", "0", "0", "1", "R$ 350,00", "0"]);
});

test("an entry counts once and stays among the confirmed", async () => {
  const id = await createPublished(organizer);
  await buyOnApi(id);
  await deliverGatewayResponses(db);
  const [{ code }] = await ticketsOf(db, id);
  for (let attempt = 0; attempt < 2; attempt++) {
    await organizer.post(`/organizer/events/${id}/check-in`, { code });
    await assertDashboard(id, ["1", "0", "1", "1", "R$ 100,00", "0"]);
  }
});

test("after a cancellation only the refunds remain, even after late gateway responses", async () => {
  const id = await createPublished(organizer, { capacity: "5" });
  await buyOnStorefront(id);
  await buyOnApi(id);
  await buyOnApi(id, declinedCard);
  await deliverGatewayResponses(db);
  const [{ code }] = await ticketsOf(db, id);
  await organizer.post(`/organizer/events/${id}/check-in`, { code });
  await buyOnApi(id);
  await assertDashboard(id, ["2", "1", "1", "2", "R$ 200,00", "0"]);

  await organizer.post(`/organizer/events/${id}/cancel`, { confirm: "yes" });
  const afterCancellation = ["0", "0", "0", "0", "R$ 0,00", "2"];
  await assertDashboard(id, afterCancellation);
  await deliverGatewayResponses(db);
  await assertDashboard(id, afterCancellation);
});

test("a burst that sells out shows exactly the capacity", async () => {
  const id = await createPublished(organizer, { capacity: "5", price: "10,00" });
  await Promise.all(Array.from({ length: 30 }, () => buyOnApi(id)));
  await deliverGatewayResponses(db);
  await assertDashboard(id, ["5", "0", "0", "0", "R$ 50,00", "0"]);
});

test("nobody but the owner sees the numbers", async () => {
  const id = await createPublished(organizer);
  for (const [browser, status] of [
    [await new Browser(app).signIn(organizerB), 404],
    [participant, 403],
    [new Browser(app), 303],
  ] as const) {
    const response = await browser.get(`/organizer/events/${id}`);
    assert.equal(response.statusCode, status);
    assert.ok(!/Confirmados|Receita|100,00/.test(response.body));
  }
});

test("the event and its numbers come from the same moment, even with a cancellation between", async () => {
  const id = await createPublished(organizer);
  await buyOnApi(id);
  await deliverGatewayResponses(db);
  const owner = (await db.query("SELECT organizer_id FROM events WHERE id = $1", [id])).rows[0]
    .organizer_id;

  const { event, dashboard } = await inSnapshot(db, async (tx) => {
    const event = await findOwnedEvent(tx, id, owner);
    assert.equal(await cancelEvent(db, id, owner), "done");
    return { event, dashboard: await readDashboard(tx, id) };
  });
  assert.equal(event?.status, "published");
  assert.deepEqual([dashboard.confirmed, dashboard.refunded], [1, 0]);
  await assertDashboard(id, ["0", "0", "0", "0", "R$ 0,00", "1"]);
});
