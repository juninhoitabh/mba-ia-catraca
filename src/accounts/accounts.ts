import type { Queryable } from "../db/database.ts";
import { newId } from "../ids.ts";
import { hashPassword, verifyPassword } from "./passwords.ts";

export type Role = "organizer" | "participant";

export interface Account {
  id: string;
  role: Role;
  name: string;
  email: string;
}

export interface NewAccount extends Omit<Account, "id"> {
  password: string;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return emailPattern.test(value);
}

/** Returns null when the e-mail is already taken. */
export async function createAccount(db: Queryable, input: NewAccount): Promise<Account | null> {
  const result = await db.query<Account>(
    `INSERT INTO accounts (id, role, name, email, password_hash)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, role, name, email`,
    [
      newId("acc"),
      input.role,
      input.name,
      input.email.toLowerCase(),
      await hashPassword(input.password),
    ],
  );
  return result.rows[0] ?? null;
}

export async function authenticate(
  db: Queryable,
  email: string,
  password: string,
): Promise<Account | null> {
  const result = await db.query<Account & { password_hash: string }>(
    "SELECT id, role, name, email, password_hash FROM accounts WHERE email = $1",
    [email.toLowerCase()],
  );
  const row = result.rows[0];
  if (!row || !(await verifyPassword(password, row.password_hash))) return null;
  return { id: row.id, role: row.role, name: row.name, email: row.email };
}
