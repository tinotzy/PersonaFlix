export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { diagnoseHydra, normalizeTitlePath } from "@/lib/hydrahd";

function hasValidToken(request: NextRequest): boolean {
  const expected = process.env.HYDRA_DIAGNOSTIC_TOKEN;
  const authorization = request.headers.get("authorization") ?? "";
  if (!expected || expected.length < 32 || !/^Bearer\s+\S+$/i.test(authorization) || authorization.length > 520) return false;
  const supplied = authorization.replace(/^Bearer\s+/i, "");
  if (!supplied || supplied.length > 512) return false;
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

export async function GET(request: NextRequest) {
  // Conceal this operational endpoint unless an owner has configured its secret.
  if (!hasValidToken(request)) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });

  const titlePath = request.nextUrl.searchParams.get("id") ?? undefined;
  if (titlePath && titlePath.length > 1000) return NextResponse.json({ error: "Invalid title path" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  if (titlePath) {
    try { normalizeTitlePath(titlePath); }
    catch { return NextResponse.json({ error: "Invalid title path" }, { status: 400, headers: { "Cache-Control": "no-store" } }); }
  }

  try {
    const result = await diagnoseHydra(titlePath);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return NextResponse.json({ error: "Diagnostic could not complete" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
