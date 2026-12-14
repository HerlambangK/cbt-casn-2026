import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql/web";
import { getServerEnv } from "@/config/env";
import * as schema from "./schema";

const env = getServerEnv();

const client = createClient({
  url: env.TURSO_CONNECTION_URL,
  authToken: env.TURSO_AUTH_TOKEN || undefined,
});

export const db = drizzle(client, { schema });
export type Database = typeof db;
