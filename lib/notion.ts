import { Client } from "@notionhq/client";
import type { DailyTask, StudyPlan } from "@/types";

export const notion = new Client({
  auth: process.env.NOTION_API_KEY,
});

const DB_ID = process.env.NOTION_DATABASE_ID!;

// 学習計画DBにタスクを一括書き込み
export async function writeTasksToNotion(plan: StudyPlan): Promise<void> {
  const tasks = plan.tasks;

  // 既存のページを削除（リセット）してから書き込む
  const existing = await notion.databases.query({ database_id: DB_ID });
  await Promise.all(
    existing.results.map((page) =>
      notion.pages.update({ page_id: page.id, archived: true })
    )
  );

  // 新しいタスクをバッチ書き込み（Notion APIは並列制限があるので10件ずつ）
  const chunks = chunkArray(tasks, 10);
  for (const chunk of chunks) {
    await Promise.all(chunk.map((task) => createNotionTask(task)));
  }
}

async function createNotionTask(task: DailyTask): Promise<void> {
  const taskLines = task.tasks
    .map((t) => `${t.bookName}：${t.description}（約${t.estimatedMinutes}分）`)
    .join("\n");

  await notion.pages.create({
    parent: { database_id: DB_ID },
    properties: {
      タスク名: {
        title: [{ text: { content: `${task.date} (${task.dayOfWeek})` } }],
      },
      予定日: {
        date: { start: task.date },
      },
      完了: {
        checkbox: false,
      },
      内容: {
        rich_text: [{ text: { content: taskLines } }],
      },
      合計時間: {
        number: Math.round(task.totalMinutes / 60 * 10) / 10,
      },
    },
  });
}

// タスクの完了状態を更新
export async function markTaskComplete(
  pageId: string,
  complete: boolean
): Promise<void> {
  await notion.pages.update({
    page_id: pageId,
    properties: {
      完了: { checkbox: complete },
    },
  });
}

// 未完了タスクを取得（リスケ用）
export async function getIncompleteTasks(): Promise<
  { pageId: string; date: string; content: string }[]
> {
  const response = await notion.databases.query({
    database_id: DB_ID,
    filter: {
      and: [
        { property: "完了", checkbox: { equals: false } },
        {
          property: "予定日",
          date: { before: new Date().toISOString().split("T")[0] },
        },
      ],
    },
  });

  return response.results.map((page: any) => ({
    pageId: page.id,
    date: page.properties["予定日"]?.date?.start ?? "",
    content:
      page.properties["内容"]?.rich_text?.[0]?.text?.content ?? "",
  }));
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
    arr.slice(i * size, i * size + size)
  );
}
