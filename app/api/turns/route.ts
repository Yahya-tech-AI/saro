import { parseModes } from "@/lib/modes";
import { addMessage, chatExists, createChat, makeTitle, touchChat } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Payload = {
  chatId?: unknown;
  text?: unknown;
  answer?: unknown;
  modes?: unknown;
};

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as Payload | null;

  const text = typeof payload?.text === "string" ? payload.text.trim() : "";
  const answer = typeof payload?.answer === "string" ? payload.answer.trim() : "";
  const modes = parseModes(payload?.modes);

  if (!text || !answer) {
    return Response.json({ error: "Both text and answer are required." }, { status: 400 });
  }

  try {
    let chatId = typeof payload?.chatId === "string" ? payload.chatId : "";
    if (!chatId || !(await chatExists(chatId))) chatId = await createChat(makeTitle(text), modes);

    await addMessage(chatId, "user", text.slice(0, 12000));
    await addMessage(chatId, "assistant", answer.slice(0, 20000));
    await touchChat(chatId, modes);

    return Response.json({ ok: true, chatId });
  } catch (err) {
    console.error("[turns] save failed", err);
    return Response.json({ error: "Could not save this conversation." }, { status: 500 });
  }
}
