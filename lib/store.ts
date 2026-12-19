import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { parseModes } from "./modes";
import { supabaseAdmin } from "./supabase";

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

type ChatRecord = {
  id: string;
  title: string;
  modes: string;
  created_at: number | string;
  updated_at: number | string;
};

type MessageRecord = {
  id: number | string;
  role: "user" | "assistant";
  content: string;
  created_at?: number | string;
  createdAt?: number | string;
};

function rows<T>(data: unknown): T[] {
  return (Array.isArray(data) ? data : []) as T[];
}

function toModes(raw: unknown): string[] {
  try {
    return parseModes(JSON.parse(String(raw)));
  } catch {
    return ["Buddy"];
  }
}

export function makeTitle(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const chars = Array.from(flat);
  return chars.length > 52 ? chars.slice(0, 52).join("") + "…" : flat || "New chat";
}

export async function createChat(title: string, modes: string[]): Promise<string> {
  const id = randomUUID();
  const now = Date.now();
  const sb = supabaseAdmin();

  if (sb) {
    const { error } = await sb.from("chats").insert({
      id,
      title: makeTitle(title),
      modes: JSON.stringify(modes),
      created_at: now,
      updated_at: now
    });
    if (error) throw new Error("Supabase createChat: " + error.message);
    return id;
  }

  getDb()
    .prepare("INSERT INTO chats (id, title, modes, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, makeTitle(title), JSON.stringify(modes), now, now);
  return id;
}

export async function chatExists(id: string): Promise<boolean> {
  const sb = supabaseAdmin();

  if (sb) {
    const { data, error } = await sb.from("chats").select("id").eq("id", id).maybeSingle();
    if (error) throw new Error("Supabase chatExists: " + error.message);
    return Boolean(data);
  }

  return Boolean(getDb().prepare("SELECT id FROM chats WHERE id = ?").get(id));
}

export async function touchChat(id: string, modes: string[]): Promise<void> {
  const sb = supabaseAdmin();

  if (sb) {
    const { error } = await sb
      .from("chats")
      .update({ updated_at: Date.now(), modes: JSON.stringify(modes) })
      .eq("id", id);
    if (error) throw new Error("Supabase touchChat: " + error.message);
    return;
  }

  getDb()
    .prepare("UPDATE chats SET updated_at = ?, modes = ? WHERE id = ?")
    .run(Date.now(), JSON.stringify(modes), id);
}

export async function addMessage(chatId: string, role: "user" | "assistant", content: string): Promise<void> {
  const sb = supabaseAdmin();

  if (sb) {
    const { error } = await sb
      .from("messages")
      .insert({ chat_id: chatId, role, content, created_at: Date.now() });
    if (error) throw new Error("Supabase addMessage: " + error.message);
    return;
  }

  getDb()
    .prepare("INSERT INTO messages (chat_id, role, content, created_at) VALUES (?, ?, ?, ?)")
    .run(chatId, role, content, Date.now());
}

export async function listChats(): Promise<ChatSummary[]> {
  const sb = supabaseAdmin();

  if (sb) {
    const { data, error } = await sb
      .from("chats")
      .select("id, title, modes, updated_at")
      .order("updated_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Supabase listChats: " + error.message);

    const chats = rows<ChatRecord>(data);
    const ids = chats.map((chat) => chat.id);
    const counts = new Map<string, number>();

    if (ids.length) {
      const { data: messages, error: messageError } = await sb
        .from("messages")
        .select("chat_id")
        .in("chat_id", ids);
      if (messageError) throw new Error("Supabase listChats count: " + messageError.message);
      for (const message of rows<{ chat_id: string }>(messages)) {
        counts.set(message.chat_id, (counts.get(message.chat_id) || 0) + 1);
      }
    }

    return chats.map((chat) => ({
      id: String(chat.id),
      title: String(chat.title),
      modes: toModes(chat.modes),
      updatedAt: Number(chat.updated_at),
      messageCount: counts.get(String(chat.id)) || 0
    }));
  }

  const list = getDb()
    .prepare(
      `SELECT c.id, c.title, c.modes, c.updated_at AS updatedAt,
              (SELECT COUNT(*) FROM messages m WHERE m.chat_id = c.id) AS messageCount
       FROM chats c
       ORDER BY c.updated_at DESC
       LIMIT 50`
    )
    .all();

  return list.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    modes: toModes(row.modes),
    updatedAt: Number(row.updatedAt),
    messageCount: Number(row.messageCount)
  }));
}

export async function getChat(id: string) {
  const sb = supabaseAdmin();

  if (sb) {
    const { data: chat, error } = await sb
      .from("chats")
      .select("id, title, modes, created_at, updated_at")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error("Supabase getChat: " + error.message);
    if (!chat) return null;

    const { data: messages, error: messageError } = await sb
      .from("messages")
      .select("id, role, content, created_at")
      .eq("chat_id", id)
      .order("id", { ascending: true })
      .limit(300);
    if (messageError) throw new Error("Supabase getChat messages: " + messageError.message);

    const record = chat as ChatRecord;
    return {
      chat: {
        id: String(record.id),
        title: String(record.title),
        modes: toModes(record.modes),
        createdAt: Number(record.created_at),
        updatedAt: Number(record.updated_at)
      },
      messages: rows<MessageRecord>(messages).map((message) => ({
        id: Number(message.id),
        role: message.role,
        content: String(message.content),
        createdAt: Number(message.created_at)
      }))
    };
  }

  const db = getDb();
  const chat = db
    .prepare("SELECT id, title, modes, created_at AS createdAt, updated_at AS updatedAt FROM chats WHERE id = ?")
    .get(id);
  if (!chat) return null;

  const messages = db
    .prepare("SELECT id, role, content, created_at AS createdAt FROM messages WHERE chat_id = ? ORDER BY id ASC LIMIT 300")
    .all(id) as unknown as StoredMessage[];

  return {
    chat: {
      id: String(chat.id),
      title: String(chat.title),
      modes: toModes(chat.modes),
      createdAt: Number(chat.createdAt),
      updatedAt: Number(chat.updatedAt)
    },
    messages: messages.map((message) => ({
      id: Number(message.id),
      role: message.role,
      content: String(message.content),
      createdAt: Number(message.createdAt)
    }))
  };
}

export async function deleteChat(id: string): Promise<boolean> {
  const sb = supabaseAdmin();

  if (sb) {
    const { data, error } = await sb.from("chats").delete().eq("id", id).select("id");
    if (error) throw new Error("Supabase deleteChat: " + error.message);
    return rows<{ id: string }>(data).length > 0;
  }

  return getDb().prepare("DELETE FROM chats WHERE id = ?").run(id).changes > 0;
}

export async function historyFor(chatId: string, limit = 24): Promise<{ role: string; content: string }[]> {
  const sb = supabaseAdmin();

  if (sb) {
    const { data, error } = await sb
      .from("messages")
      .select("role, content")
      .eq("chat_id", chatId)
      .order("id", { ascending: false })
      .limit(limit);
    if (error) throw new Error("Supabase historyFor: " + error.message);

    return rows<{ role: string; content: string }>(data)
      .reverse()
      .map((row) => ({ role: String(row.role), content: String(row.content) }));
  }

  const list = getDb()
    .prepare("SELECT role, content FROM messages WHERE chat_id = ? ORDER BY id DESC LIMIT ?")
    .all(chatId, limit) as unknown as { role: string; content: string }[];

  return list.reverse().map((row) => ({ role: String(row.role), content: String(row.content) }));
}
