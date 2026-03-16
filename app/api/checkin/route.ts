import { NextRequest, NextResponse } from "next/server";
import { markTaskComplete } from "@/lib/notion";

export async function POST(req: NextRequest) {
  try {
    const { pageId, complete } = await req.json();
    await markTaskComplete(pageId, complete);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
