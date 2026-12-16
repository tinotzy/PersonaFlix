import {NextRequest, NextResponse} from "next/server";

export async function GET(req: NextRequest) {
  try {
    const tab = req.nextUrl.searchParams.get("tab") || "";
    return NextResponse.json({
      status: true,
      source: "haidarplay",
      note: "Filter endpoint specified by HaidarPlay API spec; adapter uses search/detail based on provided source code. Filter by tab requires live HTML structure verification (not yet available from unreachable source).",
      tab: tab || null,
      available: false,
      suggestion: "Use /api/haidar/search?q=... for discovery"
    }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ status: false, source: "haidarplay", error: e.message || "Unknown" }, { status: 500 });
  }
}
export const maxDuration = 60;
