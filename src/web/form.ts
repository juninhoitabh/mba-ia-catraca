/**
 * Reads a submitted field exactly as typed. Missing or repeated fields count as empty, and so do
 * values with a NUL character, which PostgreSQL cannot store.
 */
export function rawField(body: unknown, name: string): string {
  const value = (body as Record<string, unknown> | null | undefined)?.[name];
  return typeof value === "string" && !value.includes("\0") ? value : "";
}

export function textField(body: unknown, name: string): string {
  return rawField(body, name).trim();
}
