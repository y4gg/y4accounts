import "server-only";

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { drizzle as drizzleBetterSqlite } from "drizzle-orm/better-sqlite3";

const dataDirectory = join(process.cwd(), ".data");
mkdirSync(dataDirectory, { recursive: true });

type SqliteConnection = { exec: (sql: string) => unknown };
const runtimeRequire = eval("require") as NodeRequire;
let usingBunSqlite = true;
let sqlite: SqliteConnection;

try {
  const { Database } = runtimeRequire("bun:sqlite") as { Database: new (path: string) => SqliteConnection };
  sqlite = new Database(join(dataDirectory, "y4accounts.sqlite"));
} catch {
  usingBunSqlite = false;
  const Database = runtimeRequire("better-sqlite3") as new (path: string) => SqliteConnection;
  sqlite = new Database(join(dataDirectory, "y4accounts.sqlite"));
}

sqlite.exec("PRAGMA journal_mode = WAL;");

const drizzleBun = usingBunSqlite
  ? (runtimeRequire("drizzle-orm/bun-sqlite") as { drizzle: (connection: unknown) => unknown }).drizzle
  : null;
export const db: ReturnType<typeof drizzleBetterSqlite> = (usingBunSqlite && drizzleBun ? drizzleBun(sqlite) : drizzleBetterSqlite(sqlite as any)) as ReturnType<typeof drizzleBetterSqlite>;

export function ensureDatabaseSchema() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS user (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      email_verified INTEGER NOT NULL DEFAULT 0,
      image TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS session (
      id TEXT PRIMARY KEY NOT NULL,
      expires_at INTEGER NOT NULL,
      token TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS account (
      id TEXT PRIMARY KEY NOT NULL,
      account_id TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      access_token TEXT,
      refresh_token TEXT,
      id_token TEXT,
      access_token_expires_at INTEGER,
      refresh_token_expires_at INTEGER,
      scope TEXT,
      password TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS verification (
      id TEXT PRIMARY KEY NOT NULL,
      identifier TEXT NOT NULL,
      value TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER,
      updated_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS application (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      website_url TEXT,
      client_id TEXT NOT NULL UNIQUE,
      client_secret TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at INTEGER NOT NULL
    );
  `);
}

ensureDatabaseSchema();
