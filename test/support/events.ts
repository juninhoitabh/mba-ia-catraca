import assert from "node:assert/strict";
import { toLocalInput } from "../../src/web/format.ts";
import type { Browser } from "./test-app.ts";

const dayMs = 86_400_000;

export const inDays = (days: number) => toLocalInput(new Date(Date.now() + days * dayMs));

export const eventForm = (overrides: Record<string, string> = {}): Record<string, string> => ({
  name: "Jazz no Porão",
  startsAt: inDays(30),
  venue: "Bar do Zé",
  capacity: "2",
  price: "100,00",
  ...overrides,
});

export async function createDraft(
  organizer: Browser,
  overrides: Record<string, string> = {},
): Promise<string> {
  const response = await organizer.post("/organizer/events", eventForm(overrides));
  assert.equal(response.statusCode, 303);
  return String(response.headers.location).split("/").at(-1) ?? "";
}

export async function createPublished(
  organizer: Browser,
  overrides: Record<string, string> = {},
): Promise<string> {
  const id = await createDraft(organizer, overrides);
  assert.equal((await organizer.post(`/organizer/events/${id}/publish`)).statusCode, 303);
  return id;
}
