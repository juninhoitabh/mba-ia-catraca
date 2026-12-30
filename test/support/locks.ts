import { setTimeout as sleep } from "node:timers/promises";
import { inTransaction, type Database } from "../../src/db/database.ts";
import { lockEvent } from "../../src/events/events.ts";

export async function waitForBlockedQueries(db: Database, count: number): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt++) {
    const { rows } = await db.query(
      `SELECT count(*)::integer AS blocked FROM pg_stat_activity
       WHERE datname = current_database() AND wait_event_type = 'Lock'`,
    );
    if (rows[0].blocked >= count) return;
    await sleep(10);
  }
  throw new Error(`Expected ${count} queries waiting for a lock`);
}

/** Queues the operations behind a held event lock, so they run in the given order. */
export async function runInLockOrder<First, Second>(
  db: Database,
  eventId: string,
  first: () => Promise<First>,
  second: () => Promise<Second>,
): Promise<[First, Second]> {
  return inTransaction(db, async (tx) => {
    await lockEvent(tx, eventId);
    const firstResult = first();
    await waitForBlockedQueries(db, 1);
    const secondResult = second();
    await waitForBlockedQueries(db, 2);
    return { results: Promise.all([firstResult, secondResult]) };
  }).then(({ results }) => results);
}
