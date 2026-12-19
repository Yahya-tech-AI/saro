import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const globalForDb = globalThis as unknown as { __saroDb?: DatabaseSync };

/** Writable folder for the SQLite file. Serverless hosts can only write to /tmp. */
export function dataDir(): string {
  if (process.env.SARO_DATA_DIR) return process.env.SARO_DATA_DIR;
  if (process.env.VERCEL) return path.join(os.tmpdir(), "saro-data");
  return path.join(process.cwd(), "data");
}

export function getDb(): DatabaseSync {
  if (globalForDb.__saroDb) return globalForDb.__saroDb;

  const dir = dataDir();
  fs.mkdirSync(dir, { recursive: true });

  const db = new DatabaseSync(path.join(dir, "saro.db"));
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      modes TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id, id);
  `);

  globalForDb.__saroDb = db;
  return db;
}
