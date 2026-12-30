import { createAccount, type Role } from "../accounts/accounts.ts";
import type { Database } from "./database.ts";

const demoPassword = "catraca123";

const demoAccounts: { role: Role; name: string; email: string }[] = [
  { role: "organizer", name: "Organizador A", email: "organizador.a@catraca.test" },
  { role: "organizer", name: "Organizador B", email: "organizador.b@catraca.test" },
  { role: "participant", name: "Participante Demo", email: "participante@catraca.test" },
];

export async function seed(db: Database): Promise<void> {
  for (const account of demoAccounts) {
    await createAccount(db, { ...account, password: demoPassword });
  }
}
