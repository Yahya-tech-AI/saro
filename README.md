# Saro

> One AI. Every mode. Fully yours.

Saro is an AI workspace — chat, code, build, research and agents in one place, with six
modes that can be used alone or combined. This repository contains the running app:
Next.js 16, React 19, Tailwind 4, with a working backend for live streamed model replies
and saved conversations.

Site: [saro.bot.cd](https://saro.bot.cd)

## Features

- **Six modes** — Buddy, Code, Builder, Agent, Research, Overnight.
- **Combined modes** — hold `Ctrl` (Windows) or `Cmd` (macOS) and click more modes to
  send them together. The model receives one blended instruction and answers in
  labelled sections instead of repeating itself.
- **Live streaming** — replies stream token by token with a typewriter reveal and a
  blinking caret.
- **Chat memory** — conversations are stored in SQLite (`data/saro.db`) and listed in
  the sidebar as Recent Chats. Open or delete them at any time.
- **AI online out of the box** — the free default provider needs no key, so replies are
  live immediately. Pick another provider or model from the selector at the bottom right.
- **Bring your own model** — Z.ai, OpenAI or any OpenAI-compatible API. Keys are saved on
  the server in `.saro-model.json` (mode `0600`), never in the browser and never committed.

## Local models

Alongside the hosted model, the repository carries a family of small language
models trained from scratch. They share one architecture — a character-level
transformer with causal self-attention, the same design as `aro-mini` — and each
lives in its own folder with its corpus, trainer, checkpoint and API server.

| Folder | Trained on | Parameters |
| --- | --- | --- |
| `aro-mini/` | original Aro Mini v0.1 checkpoint | — |
| `aro-code/` | this repository's TS, JS and HTML source | 630,896 |
| `aro-research/` | Wikipedia article extracts | 635,265 |
| `aro-buddy/` | public-domain story prose | 621,901 |

```bash
cd aro-code
pip install -r requirements.txt
python prepare_corpus.py
python train.py     # ~10 minutes on a CPU
python server.py    # http://127.0.0.1:8000
```

These are style demos of the Aro Mini design, not substitutes for the hosted
model: the workspace app talks to an OpenAI-compatible endpoint and does not load
these checkpoints. Each folder's README explains what its model can and cannot do.

## Getting started

Requires Node.js 22 or newer (the data layer uses the built-in `node:sqlite`).

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### Choosing a model

The selector in the bottom-right corner lists every provider and model. The default is
**Saro Free** (`openai-fast`) — a free OpenAI-compatible endpoint that needs no key, so
the app is online the moment it starts.

| Provider | Needs a key | Models |
| --- | --- | --- |
| Saro Free | no | `openai-fast` |
| Z.ai (GLM) | yes | `glm-4.6`, `glm-4.5`, `glm-4-plus`, `glm-4-flash` |
| OpenAI | yes | `gpt-4.1-mini`, `gpt-4o-mini`, `gpt-4o` |
| Custom endpoint | optional | any model your endpoint serves |

A keyed provider is selected through the **Aro Mini** card in the sidebar, which also
takes a custom API base URL. Save, and the status turns to `AI ONLINE`. The free endpoint
is shared and rate limited; a keyed provider is faster and more reliable.

Environment variables are also supported:

```bash
ZAI_API_KEY=...
ZAI_API_BASE=https://api.z.ai/api/paas/v4
ZAI_MODEL=glm-4.5-flash
```

### Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm run start   # run the production build
```

## Architecture

```
app/
  page.tsx              the workspace UI (client component)
  model-bar.tsx         provider and model selector
  layout.tsx            metadata, root layout and the selector
  globals.css           Tailwind 4, theme and markdown styles
  api/
    status/             configured state, providers and models
    config/             choose a provider and model, save or remove a key
    chat/               streaming completions, persisted to SQLite
    turns/              persist a demo answer when no key is present
    chats/              list saved chats
    chats/[id]/         load or delete one chat
lib/
  db.ts                 opens SQLite and creates the schema
  store.ts              chat and message queries
  config.ts             stored provider, base URL, model and key
  models.ts             the provider and model registry
  modes.ts              mode prompts and combined-mode prompt building
public/brand/           Saro logo, icon and animated mark
```

The database lives at `data/saro.db` and is created on first run. Both `data/` and
`.saro-model.json` are git-ignored.

## Notes

- `aro-mini/` and the other `aro-*` folders are local model experiments that the
  running site does not load; the app talks to an OpenAI-compatible endpoint
  instead.
- Accounts and Supabase are not wired up; chats are local to the machine running the
  server.
- The `Aro` ecosystem is the intelligence layer behind Saro; `Saro` is the workspace.
