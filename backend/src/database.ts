import { Pool, type PoolClient } from "pg";
import { config } from "./config";

export const database = config.databaseUrl
  ? new Pool({
      connectionString: config.databaseUrl,
      max: 10,
      min: 0,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      query_timeout: 10000,
      statement_timeout: 10000,
      application_name: "FLEXI-UNIT-FIREWALL",
      ssl: config.databaseSsl
        ? { rejectUnauthorized: true }
        : undefined
    })
  : null;

if (database) {
  database.on("error", () => {
    console.error("Unexpected PostgreSQL pool error.");
  });
}

export async function checkDatabaseConnection(): Promise<boolean> {
  if (!database) {
    return false;
  }

  let client: PoolClient | undefined;

  try {
    client = await database.connect();
    await client.query("SELECT 1");
    return true;
  } catch {
    return false;
  } finally {
    client?.release();
  }
}

export async function closeDatabase(): Promise<void> {
  if (database) {
    await database.end();
  }
}
