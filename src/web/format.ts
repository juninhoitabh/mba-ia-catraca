const offsetHours = 3;

/** "R$ 1.234,50", with a regular space so the text can be searched as written. */
export function formatMoney(cents: number): string {
  const [whole, fraction] = (cents / 100).toFixed(2).split(".");
  return `R$ ${whole.replace(/\B(?=(\d{3})+$)/g, ".")},${fraction}`;
}

/** Brasília time (UTC-03:00), as in "2027-01-05T21:00:00-03:00". */
export function toLocalIso(date: Date): string {
  const local = new Date(date.getTime() - offsetHours * 3_600_000);
  return `${local.toISOString().slice(0, 19)}-03:00`;
}

/** Value of a `datetime-local` input, as in "2027-01-05T21:00". */
export function toLocalInput(date: Date): string {
  return toLocalIso(date).slice(0, 16);
}

/** Returns null for a malformed or nonexistent date. */
export function parseLocalInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00-03:00`);
  if (Number.isNaN(date.getTime()) || toLocalInput(date) !== value) return null;
  return date;
}

export function formatDateTime(date: Date): string {
  const [day, time] = toLocalInput(date).split("T");
  return `${day.split("-").reverse().join("/")} às ${time}`;
}
