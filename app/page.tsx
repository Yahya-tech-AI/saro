"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

type IconName =
  | "home"
  | "chat"
  | "projects"
  | "agents"
  | "research"
  | "brain"
  | "user"
  | "plus"
  | "file"
  | "web"
  | "image";

function AppIcon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const shared = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const
  };

  switch (name) {
    case "home":
      return (
        <svg {...shared}>
          <path d="m3.5 10 8.5-7 8.5 7" />
          <path d="M5.5 9v11h13V9" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      );
    case "chat":
      return (
        <svg {...shared}>
          <path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3.4-.7L4 20l1.3-4A7.2 7.2 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z" />
          <path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" strokeWidth="2.5" />
        </svg>
      );
    case "projects":
      return (
        <svg {...shared}>
          <path d="m12 2.8 9 5.1v8.2l-9 5.1-9-5.1V7.9l9-5.1Z" />
          <path d="m3.5 8.2 8.5 4.9 8.5-4.9M12 13.1v7.7" />
        </svg>
      );
    case "agents":
      return (
        <svg {...shared}>
          <path d="m13 2.5-9 11h7l-1 8 10-12h-7l1-7Z" />
        </svg>
      );
    case "research":
      return (
        <svg {...shared}>
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5" />
          <path d="M8.3 10.8h5M10.8 8.3v5" />
        </svg>
      );
    case "brain":
      return (
        <svg {...shared}>
          <path d="M9.2 4.2a3.2 3.2 0 0 0-5.5 2.3 3.5 3.5 0 0 0-.3 6.1 3.6 3.6 0 0 0 3.1 5.5 3.1 3.1 0 0 0 2.7 1.7H12V4.9a3 3 0 0 0-2.8-.7Z" />
          <path d="M14.8 4.2a3.2 3.2 0 0 1 5.5 2.3 3.5 3.5 0 0 1 .3 6.1 3.6 3.6 0 0 1-3.1 5.5 3.1 3.1 0 0 1-2.7 1.7H12V4.9a3 3 0 0 1 2.8-.7Z" />
          <path d="M8 8.2c1.5 0 2.3 1 2.3 2.2M7 14.4c1.5-.2 2.6.6 3.1 1.8M16 8.2c-1.5 0-2.3 1-2.3 2.2M17 14.4c-1.5-.2-2.6.6-3.1 1.8" />
        </svg>
      );
    case "user":
      return (
        <svg {...shared}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c.7-3.3 3.2-5 7-5s6.3 1.7 7 5" />
        </svg>
      );
    case "plus":
      return (
        <svg {...shared}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "file":
      return (
        <svg {...shared}>
          <path d="M6 3.5h8l4 4V20H6z" />
          <path d="M14 3.5V8h4M9 12h6M9 16h6" />
        </svg>
      );
    case "web":
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.5 12h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case "image":
      return (
        <svg {...shared}>
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <circle cx="8.5" cy="9" r="1.5" />
          <path d="m4 17 5-5 4 4 3-3 4 4" />
        </svg>
      );
    default:
      return null;
  }
}

const modes = [
  { name: "Buddy", icon: "🧠" },
  { name: "Code", icon: "💻" },
  { name: "Builder", icon: "🛠️" },
  { name: "Agent", icon: "⚡" },
  { name: "Research", icon: "🌐" },
  { name: "Overnight", icon: "🌙" }
];

const navigation: { name: string; icon: IconName }[] = [
  { name: "Home", icon: "home" },
  { name: "Chat", icon: "chat" },
  { name: "Projects", icon: "projects" },
  { name: "Agents", icon: "agents" },
  { name: "Research", icon: "research" }
];

type ChatMessage = { id: number; role: "user" | "assistant"; content: string; streaming?: boolean };
type ChatSummary = { id: string; title: string; modes: string[]; updatedAt: number; messageCount: number };
type ModelStatus = "checking" | "online" | "offline";

const statusLabel = { checking: "CHECKING AI", online: "AI ONLINE", offline: "AI OFFLINE" };
const statusDot = {
  checking: "bg-yellow-400 animate-pulse",
  online: "bg-green-400",
  offline: "bg-red-400"
};
const statusText = {
  checking: "text-yellow-200/70",
  online: "text-green-300/80",
  offline: "text-red-300/75"
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string
  );
}

function renderInline(value: string) {
  return value
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/_([^_]+)_/g, "<em>$1</em>");
}

function renderMarkdown(raw: string) {
  const text = escapeHtml(raw.trim());
  const parts = text.split(/```/);
  let html = "";

  parts.forEach((chunk, index) => {
    if (index % 2 === 1) {
      const code = chunk.replace(/^[a-zA-Z0-9#+.-]*\n/, "");
      html += "<pre><code>" + code.replace(/\n$/, "") + "</code></pre>";
      return;
    }

    chunk.split(/\n{2,}/).forEach((block) => {
      const trimmed = block.trim();
      if (!trimmed) return;
      const lines = trimmed.split("\n");
      if (lines.every((line) => /^[-*]\s+/.test(line.trim()))) {
        html +=
          "<ul>" +
          lines.map((line) => "<li>" + renderInline(line.replace(/^[-*]\s+/, "")) + "</li>").join("") +
          "</ul>";
      } else {
        html += "<p>" + renderInline(trimmed).replace(/\n/g, "<br>") + "</p>";
      }
    });
  });

  return html;
}

function Markdown({ text }: { text: string }) {
  return <div className="saro-md" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />;
}

const replies: Record<string, string[]> = {
  Buddy: [
    "Here's how I'd think about it.\n\nLarge language models don't look up answers — they predict what comes next, one token at a time. Everything they appear to \"know\" is compressed into the patterns of their training data.\n\n**What that means in practice**\n\n- They're excellent at shape and style, weaker at facts they never saw.\n- A confident tone is not evidence. It's just likely text.\n- Grounding them in your own documents is what turns a demo into a tool.\n\nIf you tell me what you're trying to decide, I can get more specific than the textbook version.",
    "Good question — let's make it concrete rather than abstract.\n\nThe useful mental model: an AI is a very well-read collaborator with no memory of you and no stake in the outcome. It will happily fill gaps to sound finished.\n\nSo the trick is to give it three things: the goal, the constraints, and what \"good\" looks like. Vague prompts get plausible answers. Specific prompts get usable ones."
  ],
  Code: [
    "Here's a small, dependency-free version:\n\n```ts\nexport function debounce<A extends unknown[]>(\n  fn: (...args: A) => void,\n  wait = 200\n) {\n  let timer: ReturnType<typeof setTimeout> | undefined;\n\n  return (...args: A) => {\n    if (timer) clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), wait);\n  };\n}\n```\n\n**A few notes**\n\n- `wait` defaults to `200ms`, which feels right for search inputs.\n- The generic keeps argument types intact at the call site.\n- In React, memoise it so it survives re-renders.\n\nWant the `cancel()` / `flush()` variant too?",
    "Here's the shape I'd ship — small, typed, testable:\n\n```ts\nexport async function withRetry<T>(\n  task: () => Promise<T>,\n  tries = 3,\n  base = 300\n): Promise<T> {\n  let last: unknown;\n  for (let i = 0; i < tries; i++) {\n    try {\n      return await task();\n    } catch (err) {\n      last = err;\n      await new Promise((r) => setTimeout(r, base * 2 ** i));\n    }\n  }\n  throw last;\n}\n```\n\nExponential backoff, only for idempotent calls. Paste your real error and I'll point at the line."
  ],
  Builder: [
    "Here's the smallest version worth building first.\n\n**Scope**\n\n- A single page that does one job well.\n- One input, one output, no accounts.\n- Ship it publicly, then decide what's next based on who shows up.\n\n**Plan**\n\n1. Write the one-sentence promise of the product.\n2. Build the working loop before the marketing around it.\n3. Put it online behind a real URL — momentum lives there.\n4. Watch the first ten people use it, then cut the feature nobody touches.\n\nThe thing that kills small builds isn't difficulty, it's adding a second idea before the first one works. What's the one job?"
  ],
  Agent: [
    "Understood. Here's how I'd run this as a task.\n\n**Task breakdown**\n\n1. Clarify the outcome — one sentence, measurable.\n2. Gather the inputs I'd need access to.\n3. Draft the first pass and mark every assumption inline.\n4. Review against the outcome, not against effort.\n5. Hand back the result plus what I'd do differently next time.\n\nWhich step should I start with — or should I take step 3 and show you something concrete first?"
  ],
  Research: [
    "Here's how I'd map this without drowning in tabs.\n\n**The three questions worth answering**\n\n- What's the current consensus, and who disagrees with it?\n- What evidence sits underneath that consensus?\n- What's changed in the last twelve months that makes old advice stale?\n\n**Where I'd look**\n\n1. Primary sources first — papers, docs, filings.\n2. One credible skeptic, on purpose.\n3. Practitioner write-ups for the gap between theory and Tuesday.\n\nIn this local demo I can't browse, but the shape of a good answer is the same: claim, evidence, counter-claim, then your decision."
  ],
  Overnight: [
    "Queued for an overnight run. Here's what I'd do while you sleep.\n\n**Pass 1 — survey**\n\nMap the material, write down what I don't understand, and resist inventing the gaps.\n\n**Pass 2 — draft**\n\nProduce a complete version, caveats included, rather than a polished half.\n\n**Pass 3 — critique**\n\nRead it back as an unfriendly reviewer. Cut what doesn't earn its place.\n\nBy morning you'd have a draft, a list of open questions, and the two decisions only you can make."
  ]
};

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function Home() {
  const [message, setMessage] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePage, setActivePage] = useState("Home");
  const [activeModes, setActiveModes] = useState<string[]>(["Buddy"]);
  const [isSending, setIsSending] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState("");
  const [modelStatus, setModelStatus] = useState<ModelStatus>("checking");
  const [configured, setConfigured] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [provider, setProvider] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [modelInput, setModelInput] = useState("glm-4-flash");
  const [baseInput, setBaseInput] = useState("https://api.z.ai/api/paas/v4");
  const [modalStatus, setModalStatus] = useState<{ text: string; kind: "" | "ok" | "err" }>({
    text: "",
    kind: ""
  });

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const revealRef = useRef<number | null>(null);
  const pendingRef = useRef("");
  const accRef = useRef("");
  const streamDoneRef = useRef(false);
  const assistantIdRef = useRef<number | null>(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      window.scrollTo({ top: document.body.scrollHeight });
    });
  }, []);

  const loadChats = useCallback(async () => {
    try {
      const res = await fetch("/api/chats", { cache: "no-store" });
      const data = (await res.json()) as ChatSummary[];
      if (Array.isArray(data)) setChats(data);
    } catch {
      /* keep whatever we have */
    }
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      const data = (await res.json()) as {
        configured?: boolean;
        model?: string;
        apiBase?: string;
        provider?: string;
      };

      setConfigured(Boolean(data.configured));
      setModelStatus(data.configured ? "online" : "offline");
      setModelInput(data.model || "Aro Mini");
      if (data.apiBase) setBaseInput(data.apiBase);
      setProvider(data.provider || "");
    } catch {
      setConfigured(false);
      setModelStatus("offline");
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    void loadChats();
  }, [loadStatus, loadChats]);

  useEffect(() => {
    return () => {
      if (revealRef.current !== null) window.clearInterval(revealRef.current);
    };
  }, []);

  const finishReveal = useCallback(() => {
    if (revealRef.current !== null) {
      window.clearInterval(revealRef.current);
      revealRef.current = null;
    }
    const id = assistantIdRef.current;
    if (id !== null) {
      setMessages((prev) => prev.map((item) => (item.id === id ? { ...item, streaming: false } : item)));
    }
    setIsSending(false);
    void loadChats();
    scrollToBottom();
    textareaRef.current?.focus();
  }, [loadChats, scrollToBottom]);

  const startReveal = useCallback(() => {
    if (revealRef.current !== null) return;

    revealRef.current = window.setInterval(() => {
      const id = assistantIdRef.current;
      if (id === null) return;

      if (pendingRef.current) {
        const step = pendingRef.current.length > 240 ? 11 : pendingRef.current.length > 70 ? 5 : 1;
        accRef.current += pendingRef.current.slice(0, step);
        pendingRef.current = pendingRef.current.slice(step);
        const next = accRef.current;
        setMessages((prev) => prev.map((item) => (item.id === id ? { ...item, content: next } : item)));
        scrollToBottom();
        return;
      }

      if (streamDoneRef.current) {
        finishReveal();
      }
    }, 16);
  }, [finishReveal, scrollToBottom]);

  function selectMode(name: string, combine: boolean) {
    let next: string[];

    if (combine) {
      next = activeModes.includes(name) ? activeModes.filter((mode) => mode !== name) : [...activeModes, name];
    } else {
      next = [name];
    }

    if (next.length === 0) next = [name];

    setActiveModes(next);
    setError("");
  }

  const currentCommand = "/" + activeModes.map((mode) => mode.toLowerCase()).join("+");

  function pickReply(text: string) {
    const pool = replies[activeModes[0]] || replies.Buddy;
    return pool[text.length % pool.length];
  }

  async function streamReply(text: string) {
    assistantIdRef.current = null;
    accRef.current = "";
    pendingRef.current = "";
    streamDoneRef.current = false;

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId, text, modes: activeModes })
    });

    const newId = res.headers.get("x-chat-id");
    if (newId) setChatId(newId);

    if (!res.ok || !res.body) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || `The model request failed (${res.status}).`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let started = false;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;

        const data = trimmed.slice(5).trim();
        if (!data || data === "[DONE]") continue;

        let token = "";
        try {
          const json = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
          token = json.choices?.[0]?.delta?.content ?? "";
        } catch {
          continue;
        }
        if (!token) continue;

        if (!started) {
          started = true;
          const msgId = Date.now();
          assistantIdRef.current = msgId;
          setMessages((prev) => [...prev, { id: msgId, role: "assistant", content: "", streaming: true }]);
          startReveal();
        }

        pendingRef.current += token;
      }
    }

    streamDoneRef.current = true;

    if (!started) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), role: "assistant", content: "The model returned an empty reply — try sending that again." }
      ]);
      setIsSending(false);
      return;
    }

    startReveal();
  }

  async function demoReply(text: string) {
    await wait(Math.min(1600, 450 + text.length * 9));

    const answer =
      pickReply(text) +
      "\n\n_Connect a model under “Aro Mini” to get live answers instead of these demo replies._";

    const id = Date.now();
    assistantIdRef.current = id;
    setMessages((prev) => [...prev, { id, role: "assistant", content: "", streaming: true }]);

    let i = 0;
    await new Promise<void>((resolve) => {
      const timer = window.setInterval(() => {
        const step = answer.length > 1200 ? 9 : answer.length > 400 ? 5 : 2;
        i = Math.min(answer.length, i + step);
        const slice = answer.slice(0, i);
        setMessages((prev) => prev.map((item) => (item.id === id ? { ...item, content: slice } : item)));
        scrollToBottom();
        if (i >= answer.length) {
          window.clearInterval(timer);
          resolve();
        }
      }, 16);
    });

    setMessages((prev) => prev.map((item) => (item.id === id ? { ...item, streaming: false } : item)));
    setIsSending(false);
    textareaRef.current?.focus();

    try {
      const res = await fetch("/api/turns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId, text, answer, modes: activeModes })
      });
      const data = (await res.json()) as { chatId?: string };
      if (data.chatId) setChatId(data.chatId);
    } catch {
      /* the answer is still on screen */
    }

    void loadChats();
  }

  async function handleSend(event?: FormEvent) {
    event?.preventDefault();

    const text = message.trim();
    if (!text || isSending) return;

    setError("");
    setIsSending(true);
    setShowAddMenu(false);
    setMessages((prev) => [...prev, { id: Date.now(), role: "user", content: text }]);
    setMessage("");
    scrollToBottom();

    try {
      if (configured) await streamReply(text);
      else await demoReply(text);
    } catch (err) {
      streamDoneRef.current = true;
      if (revealRef.current !== null) {
        window.clearInterval(revealRef.current);
        revealRef.current = null;
      }

      setError(
        "Couldn't get a response from Aro Mini. " +
          (err instanceof Error ? err.message : "Unknown connection error.")
      );
      setIsSending(false);

      const id = assistantIdRef.current;
      if (id !== null) {
        setMessages((prev) => prev.map((item) => (item.id === id ? { ...item, streaming: false } : item)));
      }
      void loadChats();
    }
  }

  function clearChat() {
    setMessages([]);
    setMessage("");
    setChatId(null);
    setError("");
    setActiveModes(["Buddy"]);
    setShowAddMenu(false);
    textareaRef.current?.focus();
  }

  async function openChat(id: string) {
    try {
      const res = await fetch("/api/chats/" + encodeURIComponent(id), { cache: "no-store" });
      const data = (await res.json()) as {
        error?: string;
        chat?: { id: string; modes: string[] };
        messages?: { id: number; role: string; content: string }[];
      };

      if (!res.ok || !data.chat) throw new Error(data.error || "Could not open that chat.");

      setChatId(data.chat.id);
      if (Array.isArray(data.chat.modes) && data.chat.modes.length) setActiveModes(data.chat.modes);
      setMessages(
        (data.messages || []).map((item) => ({
          id: item.id,
          role: item.role === "user" ? "user" : "assistant",
          content: item.content
        }))
      );
      setMobileOpen(false);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open that chat.");
    }
  }

  async function removeChat(id: string) {
    if (!window.confirm("Delete this chat? This can't be undone.")) return;

    try {
      await fetch("/api/chats/" + encodeURIComponent(id), { method: "DELETE" });
      if (chatId === id) clearChat();
      void loadChats();
    } catch {
      /* ignore */
    }
  }

  function toggleSidebar() {
    if (window.matchMedia("(max-width: 1023px)").matches) setMobileOpen((open) => !open);
    else setSidebarOpen((open) => !open);
  }

  async function saveKey() {
    if (!keyInput.trim() && !configured) {
      setModalStatus({ text: "Paste your API key first.", kind: "err" });
      return;
    }

    setModalStatus({ text: "Saving…", kind: "" });

    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: keyInput.trim(), model: modelInput.trim(), apiBase: baseInput.trim() })
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not save the key.");

      await loadStatus();
      setModalStatus({ text: "Connected. Live answers are on.", kind: "ok" });
      window.setTimeout(() => setModalOpen(false), 750);
    } catch (err) {
      setModalStatus({ text: err instanceof Error ? err.message : "Could not save the key.", kind: "err" });
    }
  }

  async function clearKey() {
    setModalStatus({ text: "Removing…", kind: "" });

    try {
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clear: true })
      });
      await loadStatus();
      setModalStatus({ text: "Key removed. Demo replies are back.", kind: "ok" });
    } catch {
      setModalStatus({ text: "Could not remove the key.", kind: "err" });
    }
  }

  const showLabels = sidebarOpen || mobileOpen;
  const isThinking = isSending && !messages.some((item) => item.streaming);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#050506] text-white">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-[35%] top-[15%] h-[550px] w-[550px] rounded-full bg-purple-700/[0.13] blur-[160px]" />
        <div className="absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-green-500/[0.06] blur-[170px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,#050506_80%)]" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.4) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.4) 1px,transparent 1px)",
            backgroundSize: "64px 64px"
          }}
        />
      </div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[250px] flex-col border-r border-white/[0.07] bg-[#08080b]/95 backdrop-blur-2xl transition-transform duration-300 lg:transition-[width] ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 ${sidebarOpen ? "lg:w-[250px]" : "lg:w-[72px]"}`}
      >
        {/* The SARO logo itself toggles the sidebar */}
        <div
          className={`flex h-[76px] shrink-0 items-center overflow-hidden border-b border-white/[0.06] px-3 ${
            showLabels ? "gap-3" : "gap-0 lg:justify-center lg:px-0"
          }`}
        >
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={showLabels ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={showLabels}
            title={showLabels ? "Collapse sidebar" : "Expand sidebar"}
            className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl outline-none transition-all duration-300 hover:scale-105 focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            <span className="absolute inset-0 rounded-xl bg-purple-500/0 transition-colors duration-300 group-hover:bg-purple-500/10" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/saro-icon.svg"
              alt="SARO"
              className="relative h-10 w-10 rounded-xl transition-all duration-300 group-hover:drop-shadow-[0_0_12px_rgba(168,85,247,0.65)]"
            />
          </button>

          {showLabels && (
            <div className="min-w-0 overflow-hidden">
              <div className="whitespace-nowrap text-sm font-bold tracking-[0.24em]">SARO</div>
              <div className="mt-1 whitespace-nowrap text-[9px] tracking-[0.3em] text-white/35">
                POWERED BY ARO
              </div>
            </div>
          )}
        </div>

        {/* Navigation, chats and model */}
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 py-5">
          {showLabels && (
            <p className="mb-3 px-3 text-[9px] font-semibold tracking-[0.25em] text-white/30">WORKSPACE</p>
          )}

          <nav className="space-y-1" aria-label="Workspace navigation">
            {navigation.map((item) => {
              const active = activePage === item.name;

              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setActivePage(item.name);
                    setMobileOpen(false);
                  }}
                  title={!showLabels ? item.name : undefined}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.name}
                  className={`saro-nav-item group flex h-11 w-full items-center rounded-xl text-left text-sm transition-all duration-200 ${
                    showLabels ? "gap-3 px-3" : "gap-0 px-0 lg:justify-center"
                  } ${active ? "is-active" : ""}`}
                >
                  <span
                    className="saro-nav-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-200"
                  >
                    <AppIcon name={item.icon} className="h-[19px] w-[19px]" />
                  </span>

                  {showLabels && <span className="truncate">{item.name}</span>}
                </button>
              );
            })}
          </nav>

          {showLabels && (
            <>
              <div className="my-5 h-px bg-white/[0.07]" />

              <p className="mb-3 px-3 text-[9px] font-semibold tracking-[0.25em] text-white/30">
                RECENT CHATS
              </p>

              <div className="max-h-[190px] space-y-1 overflow-y-auto pr-1">
                {chats.length === 0 ? (
                  <p className="px-3 py-1 text-[11px] text-white/30">No saved chats yet</p>
                ) : (
                  chats.slice(0, 20).map((chat) => (
                    <div
                      key={chat.id}
                      role="button"
                      tabIndex={0}
                      title={chat.title}
                      onClick={() => void openChat(chat.id)}
                      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          void openChat(chat.id);
                        }
                      }}
                      className={`group flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                        chat.id === chatId
                          ? "border-purple-400/[0.18] bg-purple-500/[0.1] text-white"
                          : "border-transparent text-white/45 hover:bg-white/[0.045] hover:text-white"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{chat.title}</span>
                      <button
                        type="button"
                        aria-label="Delete chat"
                        onClick={(event) => {
                          event.stopPropagation();
                          void removeChat(chat.id);
                        }}
                        className="h-4 w-4 shrink-0 rounded text-xs leading-none text-white/30 opacity-0 transition group-hover:opacity-100 hover:text-red-300"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="my-5 h-px bg-white/[0.07]" />
            </>
          )}

          {showLabels && (
            <p className="mb-3 px-3 text-[9px] font-semibold tracking-[0.25em] text-white/30">YOUR MODEL</p>
          )}

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            title={`Aro Mini v0.1 · ${statusLabel[modelStatus]}`}
            className={`rounded-xl border border-green-400/10 bg-green-400/[0.035] text-left transition-all duration-300 hover:border-green-400/25 ${
              showLabels ? "flex w-full items-start gap-3 p-3" : "mx-auto flex h-12 w-12 items-center justify-center p-0"
            }`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-green-300/10 bg-green-300/[0.06] text-green-100/80">
              <AppIcon name="brain" className="h-6 w-6" />
            </span>

            {showLabels && (
              <span className="min-w-0 flex-1 pt-0.5">
                <span className="block text-xs font-semibold text-white/90">Aro Mini</span>
                <span className="mt-1 block truncate text-[10px] text-white/45">
                  {configured ? `Connected · ${provider || "provider"}` : "Experimental · v0.1"}
                </span>
                <span className="mt-2 flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDot[modelStatus]}`} />
                  <span className={`text-[9px] font-medium tracking-[0.08em] ${statusText[modelStatus]}`}>
                    {statusLabel[modelStatus]}
                  </span>
                </span>
              </span>
            )}
          </button>
        </div>

        {/* Signed-out profile footer */}
        <div className="shrink-0 border-t border-white/[0.06] p-3">
          <div
            title="Account unavailable — not signed in"
            aria-disabled="true"
            className={`flex min-h-[52px] w-full items-center overflow-hidden rounded-xl bg-white/[0.025] opacity-55 ${
              showLabels ? "gap-3 p-2" : "mx-auto h-11 w-11 min-h-0 justify-center p-0"
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-dashed border-white/[0.12] bg-white/[0.02] text-white/35">
              <AppIcon name="user" className="h-5 w-5" />
            </div>

            {showLabels && (
              <div className="min-w-0 flex-1">
                <p className="whitespace-nowrap text-xs font-medium text-white/55">Guest</p>
                <p className="mt-1 whitespace-nowrap text-[10px] text-white/30">Not signed in</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main workspace */}
      <div
        className={`relative z-10 min-h-screen transition-[margin] duration-300 ${
          sidebarOpen ? "lg:ml-[250px]" : "lg:ml-[72px]"
        }`}
      >
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-white/[0.06] bg-[#050506]/75 px-4 backdrop-blur-xl sm:px-6 md:px-9">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/60 lg:hidden"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-4 w-4">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>

            <div>
              <p className="text-[9px] font-semibold tracking-[0.24em] text-purple-300/70">SARO WORKSPACE</p>
              <p className="mt-1 text-xs text-white/60">{activePage}</p>
            </div>
          </div>

          <div
            className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-2 sm:px-3"
            title={`Aro Mini status: ${statusLabel[modelStatus]}`}
            role="status"
            aria-live="polite"
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${statusDot[modelStatus]}`} />
            <span className="hidden text-[8px] tracking-wider text-white/55 sm:inline sm:text-[9px]">
              {statusLabel[modelStatus]}
            </span>
          </div>
        </header>

        {/* Chat workspace */}
        <section className="mx-auto flex min-h-[calc(100vh-76px)] w-full max-w-5xl flex-col px-3 pb-10 pt-8 sm:px-6 md:px-8">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center pb-8 text-center">
              <div className="relative mb-7">
                <div className="absolute -inset-8 rounded-[40px] bg-purple-600/20 blur-3xl" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/saro-animated.svg"
                  alt="SARO"
                  className="relative h-24 w-24 rounded-[26px] border border-purple-400/20 bg-black/50 p-1 shadow-[0_0_65px_rgba(112,0,255,0.17)] sm:h-28 sm:w-28"
                />
              </div>

              <p className="mb-4 text-[9px] font-semibold tracking-[0.4em] text-purple-300/70">
                YOUR AI WORKSPACE
              </p>

              <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
                Make room for{" "}
                <span className="bg-gradient-to-r from-purple-300 via-fuchsia-400 to-green-300 bg-clip-text text-transparent">
                  ideas.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-7 text-white/45">
                One AI. Every mode. Fully yours.
                <br />
                Explore ideas, write code, and build your next project.
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-2">
                {["Explain a concept", "Help me write code", "Plan a project"].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setMessage(suggestion);
                      setError("");
                      textareaRef.current?.focus();
                    }}
                    className="rounded-full border border-white/[0.08] bg-white/[0.025] px-4 py-2.5 text-xs text-white/55 transition hover:border-purple-400/30 hover:bg-purple-500/[0.08] hover:text-white"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-3xl flex-1 space-y-6 py-5">
              {messages.map((item) => (
                <article
                  key={item.id}
                  className={`flex gap-3 ${item.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {item.role === "assistant" && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src="/brand/saro-icon.svg" alt="SARO" className="h-8 w-8 shrink-0 rounded-lg" />
                  )}

                  <div
                    className={`saro-bubble ${
                      item.role === "user" ? "saro-bubble-user" : "saro-bubble-assistant"
                    }`}
                  >
                    {item.role === "assistant" ? (
                      <>
                        <Markdown text={item.content} />
                        {item.streaming && <span className="saro-caret" aria-hidden="true" />}
                      </>
                    ) : (
                      item.content
                    )}
                  </div>
                </article>
              ))}

              {isThinking && (
                <div role="status" className="flex items-center gap-3 text-sm text-white/45">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-purple-400" />
                  Aro Mini is processing your request…
                </div>
              )}
            </div>
          )}

          {/* Message composer */}
          <div className="mx-auto mt-6 w-full max-w-3xl">
            {error && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-red-400/20 bg-red-400/[0.05] p-3 text-xs leading-5 text-red-200/90"
              >
                {error}
              </div>
            )}

            <form
              onSubmit={handleSend}
              className="saro-composer overflow-visible"
            >
              <textarea
                ref={textareaRef}
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={
                  activeModes.length > 1 ? `Message SARO in ${activeModes.join(" + ")} mode…` : "Message SARO…"
                }
                aria-label="Message SARO"
                rows={3}
                className="max-h-48 min-h-[100px] w-full resize-y bg-transparent px-5 py-5 text-sm leading-7 text-white outline-none placeholder:text-white/25 sm:px-6"
              />

              <div className="flex flex-col gap-3 border-t border-white/[0.06] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Add menu */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowAddMenu((open) => !open)}
                      aria-expanded={showAddMenu}
                      className="saro-btn saro-btn-ghost"
                    >
                      <AppIcon name="plus" className="h-4 w-4" />
                      Add
                    </button>

                    {showAddMenu && (
                      <div className="absolute bottom-12 left-0 z-30 w-44 rounded-xl border border-white/10 bg-[#101015] p-1.5 shadow-2xl">
                        {(
                          [
                            { label: "File", icon: "file" },
                            { label: "Web", icon: "web" },
                            { label: "Image", icon: "image" },
                            { label: "Project", icon: "projects" }
                          ] as { label: string; icon: IconName }[]
                        ).map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => {
                              setShowAddMenu(false);
                              setError(
                                `${item.label} attachments arrive with a signed-in workspace. For now, paste the content into the message.`
                              );
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-white/55 transition hover:bg-purple-500/10 hover:text-white"
                          >
                            <AppIcon name={item.icon} className="h-4 w-4" />
                            {item.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Active modes */}
                  {activeModes.map((name) => (
                    <button
                      key={name}
                      type="button"
                      title={activeModes.length > 1 ? `Remove ${name} from the combination` : `${name} mode`}
                      onClick={() => {
                        if (activeModes.length === 1) return;
                        setActiveModes(activeModes.filter((mode) => mode !== name));
                      }}
                      className="rounded-lg border border-purple-400/15 bg-purple-500/[0.08] px-2.5 py-2 text-xs text-purple-200"
                    >
                      {modes.find((mode) => mode.name === name)?.icon} {name}
                    </button>
                  ))}

                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={clearChat}
                      className="rounded-lg px-2 py-2 text-xs text-white/35 transition hover:text-white"
                    >
                      New chat
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!message.trim() || isSending}
                  className="saro-btn saro-btn-primary"
                >
                  {isSending ? "Thinking…" : "Send ↑"}
                </button>
              </div>
            </form>

            {/* Composer hints */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 text-[9px] text-white/30">
              <span>Enter to send · Shift + Enter for a new line</span>
              <span>{currentCommand}</span>
            </div>

            {/* Mode selector */}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {modes.map((mode) => {
                const active = activeModes.includes(mode.name);

                return (
                  <button
                    key={mode.name}
                    type="button"
                    aria-pressed={active}
                    onClick={(event) => selectMode(mode.name, event.ctrlKey || event.metaKey)}
                    className={`saro-mode ${active ? "is-active" : ""}`}
                  >
                    {mode.icon} {mode.name}
                  </button>
                );
              })}
            </div>

            {activeModes.length > 1 && (
              <p className="mt-3 text-center text-[10px] text-purple-200/60">
                Combined mode: {currentCommand} · Ctrl/Cmd-click to combine
              </p>
            )}

            <p className="mt-6 text-center text-[9px] tracking-[0.2em] text-white/20">
              SARO · ARO MINI EXPERIMENTAL INTEGRATION
            </p>
          </div>
        </section>
      </div>

      {/* Connect model */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#020204]/80 p-5 backdrop-blur-md"
          onClick={(event) => {
            if (event.target === event.currentTarget) setModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="connect-title"
            className="w-full max-w-[438px] rounded-[20px] border border-purple-400/20 bg-[#0b0b10] p-6 shadow-[0_0_80px_rgba(112,0,255,0.16)]"
          >
            <div className="flex items-center gap-3">
              <h2 id="connect-title" className="text-xl font-semibold tracking-tight">
                Connect a model
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-xs text-white/50 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 text-[11.5px] leading-6 text-white/40">
              Saro talks to any OpenAI-compatible API. Your key is saved on this machine, outside the
              public folder, and is only ever sent to the provider you choose — never to this page.
            </p>

            <label className="mt-4 block text-[9px] tracking-[0.16em] text-white/40">
              API KEY
              <input
                type="password"
                value={keyInput}
                onChange={(event) => setKeyInput(event.target.value)}
                placeholder="paste your key"
                autoComplete="off"
                spellCheck={false}
                className="mt-1.5 block w-full rounded-lg border border-white/[0.07] bg-black/50 px-3 py-2.5 text-[13px] text-white outline-none focus:border-purple-400/45"
              />
            </label>

            <label className="mt-3 block text-[9px] tracking-[0.16em] text-white/40">
              MODEL
              <input
                type="text"
                value={modelInput}
                onChange={(event) => setModelInput(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                className="mt-1.5 block w-full rounded-lg border border-white/[0.07] bg-black/50 px-3 py-2.5 text-[13px] text-white outline-none focus:border-purple-400/45"
              />
            </label>

            <label className="mt-3 block text-[9px] tracking-[0.16em] text-white/40">
              API BASE URL
              <input
                type="text"
                value={baseInput}
                onChange={(event) => setBaseInput(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                className="mt-1.5 block w-full rounded-lg border border-white/[0.07] bg-black/50 px-3 py-2.5 text-[13px] text-white outline-none focus:border-purple-400/45"
              />
            </label>

            <p
              className={`mt-3 min-h-[16px] text-[11.5px] ${
                modalStatus.kind === "ok"
                  ? "text-green-300"
                  : modalStatus.kind === "err"
                    ? "text-red-300"
                    : "text-white/45"
              }`}
            >
              {modalStatus.text}
            </p>

            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void clearKey()}
                className="mr-auto rounded-lg border border-white/[0.07] px-3 py-2 text-xs text-white/60 hover:text-white"
              >
                Remove key
              </button>
              <button
                type="button"
                onClick={() => void saveKey()}
                className="saro-btn saro-btn-primary saro-btn-sm"
              >
                Save &amp; connect
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
