import { configForRequest, configReady } from "@/lib/config";
import { buildSystemPrompt, parseModes } from "@/lib/modes";
import { addMessage, chatExists, createChat, historyFor, makeTitle, touchChat } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Payload = { chatId?: unknown; text?: unknown; modes?: unknown };
type StreamChunk = { choices?: { delta?: { content?: string }; message?: { content?: string } }[] };

function event(content: string): Uint8Array {
  return new TextEncoder().encode(
    "data: " + JSON.stringify({ choices: [{ delta: { content } }] }) + "\n\ndata: [DONE]\n\n"
  );
}

export async function POST(request: Request) {
  const cfg = configForRequest(request);
  if (!configReady(cfg)) {
    return Response.json(
      { error: "No model connected yet. Open “Connect model” and pick a model or add an API key." },
      { status: 503 }
    );
  }

  const payload = (await request.json().catch(() => null)) as Payload | null;
  const text = typeof payload?.text === "string" ? payload.text.trim() : "";
  if (!text) return Response.json({ error: "No message to send." }, { status: 400 });

  const modes = parseModes(payload?.modes);
  let chatId = typeof payload?.chatId === "string" ? payload.chatId : "";
  if (!chatId || !(await chatExists(chatId))) chatId = await createChat(makeTitle(text), modes);
  const conversationId = chatId;

  await addMessage(conversationId, "user", text.slice(0, 12000));
  await touchChat(conversationId, modes);

  const history = await historyFor(conversationId);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (cfg.apiKey) headers.Authorization = "Bearer " + cfg.apiKey;

  let upstream: Response;
  try {
    upstream = await fetch(cfg.apiBase.replace(/\/+$/, "") + "/chat/completions", {
      method: "POST",
      headers,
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
          ? "Rate limited by the provider. Wait a moment, or switch model under “Aro Mini”."
          : "The model provider returned an error" +
            (upstream.status ? " (HTTP " + upstream.status + ")" : "") +
            ".";

    return Response.json({ error: friendly }, { status: 502 });
  }

  const streamed = (upstream.headers.get("content-type") || "").includes("text/event-stream");

  // Some OpenAI-compatible endpoints ignore stream:true and answer with one JSON body.
  if (!streamed) {
    const raw = await upstream.text().catch(() => "");
    let answer = "";
    try {
      const json = JSON.parse(raw) as StreamChunk;
      answer = json.choices?.[0]?.message?.content ?? "";
    } catch {
      /* not JSON — fall through to the friendly error */
    }

    if (!answer.trim()) {
      console.error("[chat] unreadable reply", raw.slice(0, 300));
      return Response.json({ error: "The model returned an empty reply. Try again." }, { status: 502 });
    }

    await addMessage(conversationId, "assistant", answer.slice(0, 40000));
    await touchChat(conversationId, modes);

    return new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(event(answer));
          controller.close();
        }
      }),
      {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "X-Chat-Id": conversationId
        }
      }
    );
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
            await addMessage(conversationId, "assistant", answer.slice(0, 40000));
            await touchChat(conversationId, modes);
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
