import { createHash, randomBytes } from "node:crypto";
import type { Queryable } from "../db/database.ts";
import type { Account } from "./accounts.ts";

export const sessionCookie = "catraca_session";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function openSession(db: Queryable, accountId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.query(
    `INSERT INTO sessions (token_hash, account_id, expires_at)
     VALUES ($1, $2, now() + interval '7 days')`,
    [hashToken(token), accountId],
  );
  return token;
}

export async function findSessionAccount(db: Queryable, token: string): Promise<Account | null> {
  const result = await db.query<Account>(
    `SELECT a.id, a.role, a.name, a.email
     FROM sessions s JOIN accounts a ON a.id = s.account_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return result.rows[0] ?? null;
}

export async function closeSession(db: Queryable, token: string): Promise<void> {
  await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
}
