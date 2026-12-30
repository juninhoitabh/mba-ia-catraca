import type { Database } from "../../src/db/database.ts";
import { settleNextPayment } from "../../src/sales/settlement.ts";

/** Makes every waiting gateway response due and processes all of them. */
export async function deliverGatewayResponses(db: Database): Promise<void> {
  await db.query("UPDATE payments SET responds_at = now() WHERE settled_at IS NULL");
  while (await settleNextPayment(db));
}
