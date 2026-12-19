-- Saro chat storage for Supabase.
-- Run this once in the Supabase SQL editor before deploying with Supabase values set.
-- Row level security is on with no public policies, so only the service role key
-- can read or write. Use SUPABASE_SERVICE_ROLE_KEY on the server.

create table if not exists chats (
  id text primary key,
  title text not null,
  modes text not null default '[]',
  created_at bigint not null,
  updated_at bigint not null
);

create table if not exists messages (
  id bigserial primary key,
  chat_id text not null references chats(id) on delete cascade,
  role text not null,
  content text not null,
  created_at bigint not null
);

create index if not exists idx_messages_chat on messages(chat_id, id);
create index if not exists idx_chats_updated on chats(updated_at desc);

alter table chats enable row level security;
alter table messages enable row level security;
