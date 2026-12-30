import { textField } from "../web/form.ts";
import { parseLocalInput } from "../web/format.ts";
import type { EventDetails } from "./events.ts";

const maxCapacity = 1_000_000;

/** What the organizer typed, kept to fill the form again. */
export interface EventFormValues {
  name: string;
  startsAt: string;
  venue: string;
  capacity: string;
  price: string;
}

export type EventFormResult =
  | { ok: true; details: EventDetails }
  | { ok: false; errors: string[] };

export function readEventForm(body: unknown): EventFormValues {
  return {
    name: textField(body, "name"),
    startsAt: textField(body, "startsAt"),
    venue: textField(body, "venue"),
    capacity: textField(body, "capacity"),
    price: textField(body, "price"),
  };
}

export function validateEventForm(values: EventFormValues, now: Date): EventFormResult {
  const errors: string[] = [];
  const startsAt = parseLocalInput(values.startsAt);
  const capacity = parseCapacity(values.capacity);
  const priceCents = parsePriceCents(values.price);

  if (!values.name) errors.push("Informe o nome.");
  if (!values.venue) errors.push("Informe o local.");
  if (!startsAt) errors.push("Informe uma data e hora de início válidas.");
  else if (startsAt <= now) errors.push("A data de início precisa estar no futuro.");
  if (!capacity) errors.push("A lotação precisa ser um número inteiro entre 1 e 1.000.000.");
  if (!priceCents) {
    errors.push("O preço precisa ser maior que zero, no máximo R$ 9.999.999,99, como 100,00.");
  }

  if (errors.length > 0 || !startsAt || !capacity || !priceCents) return { ok: false, errors };
  return {
    ok: true,
    details: { name: values.name, venue: values.venue, startsAt, capacity, priceCents },
  };
}

function parseCapacity(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const capacity = Number(value);
  return capacity >= 1 && capacity <= maxCapacity ? capacity : null;
}

function parsePriceCents(value: string): number | null {
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(value);
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents > 0 ? cents : null;
}
