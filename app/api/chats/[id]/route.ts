import { deleteChat, getChat } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const found = getChat(id);

  if (!found) return Response.json({ error: "Chat not found" }, { status: 404 });
  return Response.json(found);
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;

  if (!deleteChat(id)) return Response.json({ error: "Chat not found" }, { status: 404 });
  return Response.json({ ok: true });
}
