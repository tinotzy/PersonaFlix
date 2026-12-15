export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { getHome } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return NextResponse.json(await getHome()); }
  catch { return NextResponse.json({ error: "Catalog temporarily unavailable" }, { status: 502 }); }
}