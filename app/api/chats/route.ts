import { listChats } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await listChats());
  } catch (err) {
    console.error("[chats] list failed", err);
    return Response.json({ error: "Could not read saved chats." }, { status: 500 });
  }
}
