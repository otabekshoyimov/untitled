import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { migrate } from "reylo";

const DB_PATH = fileURLToPath(new URL("../db/app.sqlite", import.meta.url));

export function openSqlite(filename: string = DB_PATH): DatabaseSync {
  const sqlite = new DatabaseSync(filename);
  sqlite.exec("pragma foreign_keys = on");
  sqlite.exec("pragma busy_timeout = 5000");
  if (filename !== ":memory:") {
    sqlite.exec("pragma journal_mode = wal");
  }
  return sqlite;
}

export const db = openSqlite();

export async function migrateDatabase(target: DatabaseSync = db) {
  return migrate(target);
}
