import { NextRequest, NextResponse } from "next/server";
import { reschedulePlan } from "@/lib/claude";
import { writeTasksToNotion } from "@/lib/notion";
import type { DailyTask, Settings } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const {
      remainingTasks,
      incompleteDates,
      settings,
    }: {
      remainingTasks: DailyTask[];
      incompleteDates: string[];
      settings: Settings;
    } = await req.json();

    const rescheduled = await reschedulePlan(remainingTasks, incompleteDates, settings);

    // Notionの今後14日分を更新
    await writeTasksToNotion({
      settings,
      tasks: rescheduled,
      summary: { daysLeft: 0, totalStudyHours: 0, bookBreakdown: [] },
      generatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, tasks: rescheduled });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
