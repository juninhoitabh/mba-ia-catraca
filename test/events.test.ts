import assert from "node:assert/strict";
import { test } from "node:test";
import { readEventForm, validateEventForm } from "../src/events/event-form.ts";
import { findOwnedEvent, listEventsOnSale } from "../src/events/events.ts";
import { formatDateTime, formatMoney, toLocalIso } from "../src/web/format.ts";
import { createDraft, createPublished, eventForm, inDays } from "./support/events.ts";
import {
  Browser,
  demoParticipant,
  organizerA,
  organizerB,
  startTestApp,
} from "./support/test-app.ts";

const { app, db } = await startTestApp();
const a = await new Browser(app).signIn(organizerA);
const b = await new Browser(app).signIn(organizerB);

async function storedEvent(id: string) {
  const { rows } = await db.query("SELECT * FROM events WHERE id = $1", [id]);
  return rows[0];
}

async function onSaleIds() {
  return (await listEventsOnSale(db)).map((event) => event.id);
}

test("an event is born as draft and goes on sale only after being published", async () => {
  const id = await createDraft(a);
  const page = await a.get(`/organizer/events/${id}`);
  assert.match(page.body, /Status: <strong>rascunho<\/strong>/);
  assert.match(page.body, /Jazz no Porão/);
  assert.match(page.body, /Lotação: 2\. Preço: R\$ 100,00\./);
  assert.ok(page.body.includes(`action="/organizer/events/${id}"`));
  assert.ok(page.body.includes(`action="/organizer/events/${id}/publish"`));
  assert.ok(!(await onSaleIds()).includes(id));

  await a.post(`/organizer/events/${id}/publish`);
  const onSale = (await listEventsOnSale(db)).find((event) => event.id === id);
  assert.equal(onSale?.capacity, 2);
  assert.equal(onSale?.priceCents, 10000);
});

const invalidFields: [string, string, string][] = [
  ["name", " ", "Informe o nome."],
  ["venue", "", "Informe o local."],
  ["startsAt", "", "Informe uma data e hora de início válidas."],
  ["startsAt", "amanhã", "Informe uma data e hora de início válidas."],
  ["startsAt", "2027-02-30T10:00", "Informe uma data e hora de início válidas."],
  ["startsAt", inDays(-1), "A data de início precisa estar no futuro."],
  ...["0", "-1", "1.5", "abc", "", "1000001"].map(
    (value): [string, string, string] => ["capacity", value, "A lotação precisa ser"],
  ),
  ...["0", "0,00", "-1", "abc", "", "1.000", "10000000"].map(
    (value): [string, string, string] => ["price", value, "O preço precisa ser"],
  ),
];

for (const [field, value, message] of invalidFields) {
  test(`${field} "${value}" is rejected when creating and when editing`, async () => {
    const id = await createDraft(a);
    const before = await storedEvent(id);
    const { rows: countBefore } = await db.query("SELECT count(*) FROM events");

    for (const path of ["/organizer/events", `/organizer/events/${id}`]) {
      const response = await a.post(path, eventForm({ name: "Outro nome", [field]: value }));
      assert.equal(response.statusCode, 422);
      assert.ok(response.body.includes(message));
    }
    assert.deepEqual(await storedEvent(id), before);
    assert.deepEqual((await db.query("SELECT count(*) FROM events")).rows, countBefore);
  });
}

test("the start has to be strictly after the current instant", () => {
  const values = readEventForm(eventForm({ startsAt: "2027-01-05T21:00" }));
  const validateAt = (now: string) => validateEventForm(values, new Date(now)).ok;
  assert.equal(validateAt("2027-01-05T20:59:59.999-03:00"), true);
  assert.equal(validateAt("2027-01-05T21:00:00.000-03:00"), false);
});

for (const [price, cents] of [
  ["100", 10000],
  ["100,5", 10050],
  ["0.01", 1],
  ["9999999,99", 999999999],
] as const) {
  test(`price "${price}" is stored as ${cents} cents`, async () => {
    assert.equal((await storedEvent(await createDraft(a, { price }))).price_cents, cents);
  });
}

test("a published event can be edited and stays published", async () => {
  const id = await createPublished(a);
  const response = await a.post(
    `/organizer/events/${id}`,
    eventForm({
      name: "Samba",
      startsAt: "2099-01-05T21:00",
      venue: "Praça",
      capacity: "3",
      price: "150,00",
    }),
  );
  assert.equal(response.statusCode, 303);
  const event = await storedEvent(id);
  assert.deepEqual(
    [event.name, event.venue, event.capacity, event.price_cents, event.status],
    ["Samba", "Praça", 3, 15000, "published"],
  );
  assert.equal(toLocalIso(event.starts_at), "2099-01-05T21:00:00-03:00");
});

test("a cancelled event cannot be edited or published", async () => {
  const id = await createPublished(a);
  await db.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [id]);
  const before = await storedEvent(id);

  assert.equal((await a.post(`/organizer/events/${id}`, eventForm())).statusCode, 409);
  assert.equal((await a.post(`/organizer/events/${id}/publish`)).statusCode, 409);
  assert.deepEqual(await storedEvent(id), before);

  const page = await a.get(`/organizer/events/${id}`);
  assert.match(page.body, /cancelado/);
  assert.ok(!page.body.includes("Salvar") && !page.body.includes("Publicar"));
});

test("only the owner sees and operates an event", async () => {
  const id = await createDraft(a, { name: "Segredo de A" });
  const before = await storedEvent(id);
  const url = `/organizer/events/${id}`;
  const participant = await new Browser(app).signIn(demoParticipant);
  const visitor = new Browser(app);

  assert.match((await a.get("/organizer")).body, /Segredo de A/);
  assert.ok(!(await b.get("/organizer")).body.includes("Segredo de A"));

  for (const [browser, status] of [
    [b, 404],
    [participant, 403],
    [visitor, 303],
  ] as const) {
    for (const response of [
      await browser.get(url),
      await browser.post(url, eventForm()),
      await browser.post(`${url}/publish`),
    ]) {
      assert.equal(response.statusCode, status);
      assert.ok(!response.body.includes("Segredo de A"));
    }
  }
  assert.deepEqual(await storedEvent(id), before);
  assert.equal(await findOwnedEvent(db, id, "acc_unknown"), null);
});

test("money and dates follow the Brazilian format", () => {
  assert.equal(formatMoney(0), "R$ 0,00");
  assert.equal(formatMoney(123456789), "R$ 1.234.567,89");
  const date = new Date("2027-01-06T00:00:00Z");
  assert.equal(toLocalIso(date), "2027-01-05T21:00:00-03:00");
  assert.equal(formatDateTime(date), "05/01/2027 às 21:00");
});
