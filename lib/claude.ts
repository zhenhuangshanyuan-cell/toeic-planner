import Anthropic from "@anthropic-ai/sdk";
import type { Settings, DailyTask, StudyPlan } from "@/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── プラン生成 ──────────────────────────────────────────────────────
export async function generateStudyPlan(settings: Settings): Promise<StudyPlan> {
  const today = new Date();
  const exam = new Date(settings.examDate);
  const daysLeft = Math.ceil((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  // 総学習時間を計算
  let totalHours = 0;
  const tempDate = new Date(today);
  for (let i = 0; i < daysLeft; i++) {
    const dow = tempDate.getDay();
    totalHours += dow === 0 || dow === 6 ? settings.weekendHours : settings.weekdayHours;
    tempDate.setDate(tempDate.getDate() + 1);
  }

  const bookDesc = settings.books
    .map((b) => `- ${b.name}（${b.category}、${b.pages}ページ/問、${b.laps}周目標）`)
    .join("\n");

  const prompt = `あなたはTOEIC学習のエキスパートコーチです。以下の条件から、試験日までの日次学習タスクをJSON形式で生成してください。

## 条件
- 今日: ${today.toISOString().split("T")[0]}
- 試験日: ${settings.examDate}（残り${daysLeft}日）
- 目標スコア: ${settings.targetScore}点
- 現在のスコア: ${settings.currentScore ?? "不明"}点
- 平日の学習時間: ${settings.weekdayHours}時間
- 休日の学習時間: ${settings.weekendHours}時間
- 総学習可能時間: 約${Math.round(totalHours)}時間

## 使用教材
${bookDesc}

## 出力形式（JSON only, 余計なテキスト不要）
{
  "summary": {
    "strategy": "全体戦略の説明（2〜3文）",
    "bookBreakdown": [
      { "name": "教材名", "hoursAllocated": 数値, "laps": 周回数 }
    ]
  },
  "tasks": [
    {
      "date": "YYYY-MM-DD",
      "dayOfWeek": "月",
      "tasks": [
        {
          "bookName": "教材名",
          "description": "具体的な内容（例: p.1〜p.30 / 語彙Ch.1）",
          "estimatedMinutes": 数値,
          "category": "カテゴリ名"
        }
      ],
      "totalMinutes": 数値
    }
  ]
}

## 注意
- tasksは今日から最大30日分を生成（それ以降は週次ペース目安で対応）
- 各日のtotalMinutesは平日=${settings.weekdayHours * 60}分、休日=${settings.weekendHours * 60}分に合わせる
- 週1回は復習デーを入れる
- 試験1週間前はペースを落として模試演習に集中
- descriptionは「p.XX〜p.YY」「Ch.X 語彙XX〜XX語」のように具体的に`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 16000,
    messages: [{ role: "user", content: prompt }],
  });

  const text = response.content.find((c) => c.type === "text")?.text ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("AIのレスポンスからJSONを取得できませんでした");

  const parsed = JSON.parse(jsonMatch[0]);

  return {
    settings,
    tasks: parsed.tasks as DailyTask[],
    summary: {
      daysLeft,
      totalStudyHours: Math.round(totalHours),
      bookBreakdown: parsed.summary.bookBreakdown,
    },
    generatedAt: new Date().toISOString(),
  };
}

// ── 自動リスケ ──────────────────────────────────────────────────────
export async function reschedulePlan(
  remainingTasks: DailyTask[],
  incompleteDates: string[],
  settings: Settings
): Promise<DailyTask[]> {
  const today = new Date().toISOString().split("T")[0];
  const exam = new Date(settings.examDate);
  const daysLeft = Math.ceil(
    (exam.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  const tasksSummary = remainingTasks
    .slice(0, 14)
    .map((t) => `${t.date}(${t.dayOfWeek}): ${t.tasks.map((x) => x.description).join(" / ")}`)
    .join("\n");

  const prompt = `TOEIC学習プランのリスケジュールをしてください。

## 状況
- 今日: ${today}
- 試験日まで残り: ${daysLeft}日
- 未完了だった日付: ${incompleteDates.join(", ")}
- 目標スコア: ${settings.targetScore}点

## 今後14日分の現在のプラン
${tasksSummary}

## 指示
未完了タスクの内容を今後のプランに組み込み直し、無理のないスケジュールで再配分してください。
試験日は変わりません。優先度の低い内容を削ってでも重要教材を優先してください。

## 出力形式（JSON only）
{
  "tasks": [
    {
      "date": "YYYY-MM-DD",
      "dayOfWeek": "月",
      "tasks": [
        { "bookName": "教材名", "description": "内容", "estimatedMinutes": 数値, "category": "カテゴリ" }
      ],
      "totalMinutes": 数値
    }
  ],
  "rescheduleNote": "リスケの説明（1〜2文）"
}`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4000,
    messages: [{ role: "user", content: prompt }],
  });

  const text = response.content.find((c) => c.type === "text")?.text ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("リスケのJSONを取得できませんでした");

  const parsed = JSON.parse(jsonMatch[0]);
  return parsed.tasks as DailyTask[];
}
