import { buildApp } from "./app.ts";
import { connect } from "./db/database.ts";
import { migrate } from "./db/migrate.ts";
import { seed } from "./db/seed.ts";
import { requiredEnv } from "./env.ts";

const db = connect(requiredEnv("DATABASE_URL"));
await migrate(db);
await seed(db);

const app = await buildApp({ db, logger: true });
await app.listen({ host: "0.0.0.0", port: 3000 });

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await db.end();
    process.exit(0);
  });
}
