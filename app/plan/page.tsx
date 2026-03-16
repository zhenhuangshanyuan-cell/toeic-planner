"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { storage } from "@/lib/storage";
import type { StudyPlan, DailyTask } from "@/types";
import Link from "next/link";

const DOW_COLOR: Record<string, string> = {
  土: "var(--blue)", 日: "var(--red)",
};

export default function PlanPage() {
  const router = useRouter();
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [filter, setFilter] = useState<"all" | "week1" | "week2" | "remaining">("week1");
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const p = storage.getPlan();
    if (!p) { router.push("/"); return; }
    setPlan(p);
  }, [router]);

  if (!plan) return null;

  const allTasks = plan.tasks;
  const daysLeft = Math.ceil((new Date(plan.settings.examDate).getTime() - Date.now()) / 86400000);

  const getFilteredTasks = () => {
    const startIdx = allTasks.findIndex((t) => t.date >= today);
    const from = startIdx >= 0 ? startIdx : 0;
    if (filter === "week1") return allTasks.slice(from, from + 7);
    if (filter === "week2") return allTasks.slice(from + 7, from + 14);
    if (filter === "remaining") return allTasks.slice(from);
    return allTasks;
  };

  const filteredTasks = getFilteredTasks();
  const totalHours = filteredTasks.reduce((s, t) => s + t.totalMinutes / 60, 0);

  const checkins = storage.getAllCheckins();
  const checkinMap = Object.fromEntries(checkins.map((c) => [c.date, c]));

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px 80px" }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div className="mono" style={{ fontSize: 11, color: "var(--accent)", letterSpacing: ".12em", marginBottom: 8 }}>
          STUDY PLAN
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <h1 style={{ fontSize: 22, fontWeight: 500 }}>学習プラン全体</h1>
          <div style={{ textAlign: "right" }}>
            <div className="mono" style={{ fontSize: 24, fontWeight: 500, color: "var(--accent)" }}>{daysLeft}日</div>
            <div style={{ fontSize: 11, color: "var(--muted)" }}>試験まで</div>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 20 }}>
        {[
          { label: "目標スコア", value: `${plan.settings.targetScore}点` },
          { label: "現在スコア", value: plan.settings.currentScore ? `${plan.settings.currentScore}点` : "—" },
          { label: "総学習時間", value: `${plan.summary.totalStudyHours}h` },
          { label: "登録教材", value: `${plan.settings.books.length}冊` },
        ].map((item) => (
          <div key={item.label} style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 6, padding: "12px 14px" }}>
            <div className="mono" style={{ fontSize: 10, color: "var(--muted)", marginBottom: 4 }}>{item.label}</div>
            <div style={{ fontSize: 18, fontWeight: 500 }}>{item.value}</div>
          </div>
        ))}
      </div>

      {/* Book breakdown */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="mono" style={{ fontSize: 11, color: "var(--muted)", marginBottom: 12 }}>教材ごとの割当時間</div>
        {plan.summary.bookBreakdown.map((b) => {
          const pct = Math.round((b.hoursAllocated / plan.summary.totalStudyHours) * 100);
          return (
            <div key={b.name} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                <span>{b.name}</span>
                <span style={{ color: "var(--muted)" }}>{b.hoursAllocated}h / {b.laps}周</span>
              </div>
              <div style={{ height: 4, background: "var(--surface2)", borderRadius: 2, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: "var(--accent)", borderRadius: 2 }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {(["week1", "week2", "remaining", "all"] as const).map((f) => (
          <button
            key={f}
            className="btn"
            onClick={() => setFilter(f)}
            style={{
              fontSize: 12, padding: "5px 12px",
              background: filter === f ? "var(--accent)" : "var(--surface)",
              color: filter === f ? "#0f0f0f" : "var(--muted)",
              borderColor: filter === f ? "var(--accent)" : "var(--border)",
            }}
          >
            {{ week1: "今後1週間", week2: "2週目", remaining: "残り全期間", all: "全て" }[f]}
          </button>
        ))}
        <div style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)", alignSelf: "center" }}>
          {filteredTasks.length}日 / {Math.round(totalHours * 10) / 10}h
        </div>
      </div>

      {/* Task list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {filteredTasks.map((task) => {
          const isToday = task.date === today;
          const isPast = task.date < today;
          const checkin = checkinMap[task.date];

          return (
            <div
              key={task.date}
              style={{
                background: isToday ? "rgba(200,240,76,.05)" : "var(--surface)",
                border: `0.5px solid ${isToday ? "rgba(200,240,76,.3)" : "var(--border)"}`,
                borderRadius: 6,
                padding: "12px 16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {isToday && <span className="badge badge-green" style={{ fontSize: 10 }}>TODAY</span>}
                  <span style={{ fontWeight: 500, fontSize: 13 }}>{task.date}</span>
                  <span className="mono" style={{ fontSize: 12, color: DOW_COLOR[task.dayOfWeek] ?? "var(--muted)" }}>
                    {task.dayOfWeek}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {checkin && (
                    <span className={`badge ${checkin.completionRate >= 80 ? "badge-green" : checkin.completionRate >= 50 ? "badge-amber" : "badge-red"}`}>
                      {checkin.completionRate}%完了
                    </span>
                  )}
                  {isPast && !checkin && <span className="badge badge-gray">未記録</span>}
                  <span className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>
                    {Math.round(task.totalMinutes / 60 * 10) / 10}h
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {task.tasks.map((t, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, fontSize: 12 }}>
                    <span style={{ color: "var(--accent-dim)", flexShrink: 0 }}>▸</span>
                    <span style={{ color: "var(--text)" }}>{t.bookName}</span>
                    <span style={{ color: "var(--muted)", flex: 1 }}>{t.description}</span>
                    <span className="mono" style={{ color: "var(--muted2)", flexShrink: 0 }}>{t.estimatedMinutes}m</span>
                  </div>
                ))}
              </div>
              {checkin?.memo && (
                <div style={{ marginTop: 8, fontSize: 12, color: "var(--muted)", borderTop: "0.5px solid var(--border)", paddingTop: 6 }}>
                  📝 {checkin.memo}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Nav */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
        <Link href="/checkin" style={{ textDecoration: "none" }}>
          <button className="btn">← 今日のチェックイン</button>
        </Link>
        <Link href="/" style={{ textDecoration: "none" }}>
          <button className="btn">設定を変更</button>
        </Link>
      </div>
    </div>
  );
}
