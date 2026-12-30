import { readdir, readFile } from "node:fs/promises";
import { inTransaction, type Database } from "./database.ts";

const migrationsUrl = new URL("./migrations/", import.meta.url);

export async function migrate(db: Database): Promise<void> {
  const files = (await readdir(migrationsUrl)).filter((name) => name.endsWith(".sql")).sort();
  await inTransaction(db, async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtext('catraca_migrations'))");
    await tx.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)");
    const applied = await tx.query<{ name: string }>("SELECT name FROM schema_migrations");
    const appliedNames = new Set(applied.rows.map((row) => row.name));
    for (const file of files) {
      if (appliedNames.has(file)) continue;
      await tx.query(await readFile(new URL(file, migrationsUrl), "utf8"));
      await tx.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
    }
  });
}
