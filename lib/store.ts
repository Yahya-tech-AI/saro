import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { parseModes } from "./modes";

export type ChatSummary = {
  id: string;
  title: string;
  modes: string[];
  updatedAt: number;
  messageCount: number;
};

export type StoredMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
};

export function makeTitle(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const chars = Array.from(flat);
  return chars.length > 52 ? chars.slice(0, 52).join("") + "…" : flat || "New chat";
}

export function createChat(title: string, modes: string[]): string {
  const db = getDb();
  const id = randomUUID();
  const now = Date.now();
  db.prepare("INSERT INTO chats (id, title, modes, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").run(
    id,
    makeTitle(title),
    JSON.stringify(modes),
    now,
    now
  );
  return id;
}

export function chatExists(id: string): boolean {
  return Boolean(getDb().prepare("SELECT id FROM chats WHERE id = ?").get(id));
}

export function touchChat(id: string, modes: string[]): void {
  getDb()
    .prepare("UPDATE chats SET updated_at = ?, modes = ? WHERE id = ?")
    .run(Date.now(), JSON.stringify(modes), id);
}

export function addMessage(chatId: string, role: "user" | "assistant", content: string): void {
  getDb()
    .prepare("INSERT INTO messages (chat_id, role, content, created_at) VALUES (?, ?, ?, ?)")
    .run(chatId, role, content, Date.now());
}

export function listChats(): ChatSummary[] {
  const rows = getDb()
    .prepare(
      `SELECT c.id, c.title, c.modes, c.updated_at AS updatedAt,
              (SELECT COUNT(*) FROM messages m WHERE m.chat_id = c.id) AS messageCount
       FROM chats c
       ORDER BY c.updated_at DESC
       LIMIT 50`
    )
    .all();

  return rows.map((row) => {
    let modes: string[] = ["Buddy"];
    try {
      modes = parseModes(JSON.parse(String(row.modes)));
    } catch {
      /* keep default */
    }
    return {
      id: String(row.id),
      title: String(row.title),
      modes,
      updatedAt: Number(row.updatedAt),
      messageCount: Number(row.messageCount)
    };
  });
}

export function getChat(id: string) {
  const db = getDb();
  const chat = db
    .prepare("SELECT id, title, modes, created_at AS createdAt, updated_at AS updatedAt FROM chats WHERE id = ?")
    .get(id);

  if (!chat) return null;

  let modes: string[] = ["Buddy"];
  try {
    modes = parseModes(JSON.parse(String(chat.modes)));
  } catch {
    /* keep default */
  }

  const messages = db
    .prepare("SELECT id, role, content, created_at AS createdAt FROM messages WHERE chat_id = ? ORDER BY id ASC LIMIT 300")
    .all(id) as unknown as StoredMessage[];

  return {
    chat: {
      id: String(chat.id),
      title: String(chat.title),
      modes,
      createdAt: Number(chat.createdAt),
      updatedAt: Number(chat.updatedAt)
    },
    messages
  };
}

export function deleteChat(id: string): boolean {
  return getDb().prepare("DELETE FROM chats WHERE id = ?").run(id).changes > 0;
}

export function historyFor(chatId: string, limit = 24): { role: string; content: string }[] {
  const rows = getDb()
    .prepare("SELECT role, content FROM messages WHERE chat_id = ? ORDER BY id DESC LIMIT ?")
    .all(chatId, limit) as unknown as { role: string; content: string }[];

  return rows.reverse().map((row) => ({ role: row.role, content: row.content }));
}
