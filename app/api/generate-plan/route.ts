import { NextRequest, NextResponse } from "next/server";
import { generateStudyPlan } from "@/lib/claude";
import { writeTasksToNotion } from "@/lib/notion";
import type { Settings } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const settings: Settings = await req.json();

    // Claude APIでプラン生成
    const plan = await generateStudyPlan(settings);

    // Notion DBに書き込み
    await writeTasksToNotion(plan);

    return NextResponse.json({ ok: true, plan });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
