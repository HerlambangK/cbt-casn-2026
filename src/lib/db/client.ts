import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { getServerEnv } from "@/config/env";
import * as schema from "./schema";

const env = getServerEnv();

const client = createClient({
  url: env.TURSO_CONNECTION_URL,
  authToken: env.TURSO_AUTH_TOKEN || undefined,
});

// Ensure SQLite foreign keys are enforced on libSQL connections.
void client.execute("PRAGMA foreign_keys = ON;");

export const db = drizzle(client, { schema });
export type Database = typeof db;
