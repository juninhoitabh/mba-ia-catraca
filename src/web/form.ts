/** Reads a submitted field exactly as typed; missing or repeated fields count as empty. */
export function rawField(body: unknown, name: string): string {
  const value = (body as Record<string, unknown> | null | undefined)?.[name];
  return typeof value === "string" ? value : "";
}

export function textField(body: unknown, name: string): string {
  return rawField(body, name).trim();
}
