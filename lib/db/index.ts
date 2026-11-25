import "server-only";

import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";

import * as schema from "@/lib/db/schema";

const databaseUrl = process.env.DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5432/y4accounts";
const client = postgres(databaseUrl, {
  max: 10,
  connect_timeout: 5,
  idle_timeout: 20,
});

export const db = drizzle(client, { schema });
