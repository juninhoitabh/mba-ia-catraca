import { setTimeout as sleep } from "node:timers/promises";
import { inTransaction, type Database } from "../db/database.ts";

const pollIntervalMs = 200;

/**
 * Applies one gateway response that is due and reports whether there was any.
 * Only a pending ticket changes, so a response that arrives after a cancellation has no effect.
 */
export function settleNextPayment(db: Database): Promise<boolean> {
  return inTransaction(db, async (tx) => {
    const due = await tx.query<{ ticket_id: string; outcome: "approved" | "declined" }>(
      `SELECT ticket_id, outcome FROM payments
       WHERE settled_at IS NULL AND responds_at <= now()
       ORDER BY responds_at
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
    );
    const payment = due.rows[0];
    if (!payment) return false;

    await tx.query("UPDATE tickets SET status = $2 WHERE id = $1 AND status = 'pending'", [
      payment.ticket_id,
      payment.outcome === "approved" ? "confirmed" : "declined",
    ]);
    await tx.query("UPDATE payments SET settled_at = now() WHERE ticket_id = $1", [
      payment.ticket_id,
    ]);
    return true;
  });
}

/** Processes gateway responses in the background. The returned function stops the worker. */
export function startSettlementWorker(db: Database): () => Promise<void> {
  const controller = new AbortController();
  const { signal } = controller;

  async function run() {
    while (!signal.aborted) {
      try {
        if (await settleNextPayment(db)) continue;
      } catch (error) {
        console.error("Failed to process a gateway response", error);
      }
      await sleep(pollIntervalMs, undefined, { signal }).catch(() => undefined);
    }
  }

  const running = run();
  return () => {
    controller.abort();
    return running;
  };
}
