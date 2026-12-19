import { deleteChat, getChat } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;

  try {
    const found = await getChat(id);
    if (!found) return Response.json({ error: "Chat not found" }, { status: 404 });
    return Response.json(found);
  } catch (err) {
    console.error("[chats] load failed", err);
    return Response.json({ error: "Could not open this chat." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;

  try {
    if (!(await deleteChat(id))) return Response.json({ error: "Chat not found" }, { status: 404 });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[chats] delete failed", err);
    return Response.json({ error: "Could not delete this chat." }, { status: 500 });
  }
}
