import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { shots } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(shots).orderBy(desc(shots.id)).limit(60);
    return NextResponse.json({ shots: rows });
  } catch (e) {
    return NextResponse.json({ shots: [], error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { title?: string; note?: string; state?: unknown; thumb?: string; storyNo?: number | null };
    const title = (body.title ?? "").toString().trim().slice(0, 120);
    if (!title || typeof body.state !== "object" || body.state === null) {
      return NextResponse.json({ error: "Judul dan state wajib diisi" }, { status: 400 });
    }
    const thumb = typeof body.thumb === "string" && body.thumb.length < 400_000 ? body.thumb : "";
    const [row] = await db
      .insert(shots)
      .values({ title, note: (body.note ?? "").toString().slice(0, 1000), state: body.state, thumb, storyNo: body.storyNo ?? null })
      .returning();
    return NextResponse.json({ shot: row });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "id tidak valid" }, { status: 400 });
  try {
    await db.delete(shots).where(eq(shots.id, id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
