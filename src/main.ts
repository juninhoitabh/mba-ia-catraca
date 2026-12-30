import { buildApp } from "./app.ts";
import { connect } from "./db/database.ts";
import { migrate } from "./db/migrate.ts";
import { seed } from "./db/seed.ts";
import { requiredEnv } from "./env.ts";
import { simulatedGateway } from "./sales/gateway.ts";
import { startSettlementWorker } from "./sales/settlement.ts";

const db = connect(requiredEnv("DATABASE_URL"));
await migrate(db);
await seed(db);

const app = await buildApp({
  db,
  gateway: simulatedGateway,
  partnerApiKey: requiredEnv("PARTNER_API_KEY"),
  logger: true,
});
await app.listen({ host: "0.0.0.0", port: 3000 });
const stopSettlementWorker = startSettlementWorker(db);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await stopSettlementWorker();
    await db.end();
    process.exit(0);
  });
}
