import { readConfig } from "@/lib/config";
import { buildSystemPrompt, parseModes } from "@/lib/modes";
import { addMessage, chatExists, createChat, historyFor, makeTitle, touchChat } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Payload = { chatId?: unknown; text?: unknown; modes?: unknown };
type StreamChunk = { choices?: { delta?: { content?: string } }[] };

export async function POST(request: Request) {
  const cfg = readConfig();
  if (!cfg.apiKey) {
    return Response.json(
      { error: "No model connected yet. Open “Connect model” and add an API key." },
      { status: 503 }
    );
  }

  const payload = (await request.json().catch(() => null)) as Payload | null;
  const text = typeof payload?.text === "string" ? payload.text.trim() : "";
  if (!text) return Response.json({ error: "No message to send." }, { status: 400 });

  const modes = parseModes(payload?.modes);
  let chatId = typeof payload?.chatId === "string" ? payload.chatId : "";
  if (!chatId || !chatExists(chatId)) chatId = createChat(makeTitle(text), modes);
  const conversationId = chatId;

  addMessage(conversationId, "user", text.slice(0, 12000));
  touchChat(conversationId, modes);

  const history = historyFor(conversationId);

  let upstream: Response;
  try {
    upstream = await fetch(cfg.apiBase + "/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + cfg.apiKey },
      body: JSON.stringify({
        model: cfg.model,
        stream: true,
        temperature: 0.7,
        messages: [{ role: "system", content: buildSystemPrompt(modes) }, ...history]
      })
    });
  } catch {
    return Response.json(
      { error: "Could not reach the model provider. Check the API base URL and your connection." },
      { status: 502 }
    );
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    console.error("[chat] upstream failure", upstream.status, detail.slice(0, 400));

    const friendly =
      upstream.status === 401 || upstream.status === 403
        ? "The provider rejected the API key. Check the key and that your account has credit."
        : upstream.status === 429
          ? "Rate limited by the provider. Wait a moment and send again."
          : "The model provider returned an error" +
            (upstream.status ? " (HTTP " + upstream.status + ")" : "") +
            ".";

    return Response.json({ error: friendly }, { status: 502 });
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answer = "";

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          controller.enqueue(value);

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;

            const data = trimmed.slice(5).trim();
            if (!data || data === "[DONE]") continue;

            try {
              const json = JSON.parse(data) as StreamChunk;
              const delta = json.choices?.[0]?.delta?.content;
              if (delta) answer += delta;
            } catch {
              /* partial event, ignored */
            }
          }
        }
      } catch (err) {
        console.error("[chat] stream interrupted", err);
      } finally {
        if (answer.trim()) {
          try {
            addMessage(conversationId, "assistant", answer.slice(0, 40000));
            touchChat(conversationId, modes);
          } catch (err) {
            console.error("[chat] could not save reply", err);
          }
        }
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Chat-Id": conversationId
    }
  });
}
