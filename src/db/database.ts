import { Pool, type PoolClient } from "pg";

export type Database = Pool;
export type Queryable = Pick<PoolClient, "query">;

export function connect(connectionString: string): Database {
  const pool = new Pool({ connectionString, max: 10 });
  pool.on("error", (error) => console.error("Idle database client failed", error));
  return pool;
}

export async function inTransaction<T>(
  db: Database,
  work: (tx: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await db.connect();
  let connectionError: Error | undefined;
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch((rollbackError: Error) => {
      connectionError = rollbackError;
    });
    throw error;
  } finally {
    client.release(connectionError);
  }
}
