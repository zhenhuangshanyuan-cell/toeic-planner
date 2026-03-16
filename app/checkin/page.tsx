"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { storage } from "@/lib/storage";
import type { StudyPlan, DailyTask, CheckinRecord } from "@/types";
import Link from "next/link";

export default function CheckinPage() {
  const router = useRouter();
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [today, setToday] = useState("");
  const [todayTask, setTodayTask] = useState<DailyTask | null>(null);
  const [checked, setChecked] = useState<boolean[]>([]);
  const [memo, setMemo] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleNote, setRescheduleNote] = useState("");

  // 直近7日の進捗
  const [recentCheckins, setRecentCheckins] = useState<CheckinRecord[]>([]);

  useEffect(() => {
    const p = storage.getPlan();
    if (!p) { router.push("/"); return; }
    setPlan(p);

    const todayStr = new Date().toISOString().split("T")[0];
    setToday(todayStr);

    const task = p.tasks.find((t) => t.date === todayStr) ?? null;
    setTodayTask(task);
    if (task) setChecked(new Array(task.tasks.length).fill(false));

    // 既存のチェックイン読み込み
    const existing = storage.getCheckin(todayStr);
    if (existing) {
      setMemo(existing.memo);
      setSaved(true);
    }

    // 直近7日
    const allCheckins = storage.getAllCheckins();
    const recent = allCheckins
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7);
    setRecentCheckins(recent);
  }, [router]);

  const completionRate = checked.length > 0
    ? Math.round((checked.filter(Boolean).length / checked.length) * 100)
    : 0;

  const handleSave = async () => {
    if (!plan || !todayTask) return;
    setSaving(true);

    const record: CheckinRecord = {
      date: today,
      completedTaskIds: todayTask.tasks
        .filter((_, i) => checked[i])
        .map((t) => t.bookName + t.description),
      completionRate,
      memo,
      rescheduled: false,
    };
    storage.saveCheckin(record);
    setSaved(true);
    setSaving(false);
  };

  const handleReschedule = async () => {
    if (!plan) return;
    setRescheduling(true);
    setRescheduleNote("");

    // 未完了だった過去の日付を収集
    const allCheckins = storage.getAllCheckins();
    const incompleteDates = allCheckins
      .filter((c) => c.completionRate < 80)
      .map((c) => c.date);

    // 今日以降のタスクを取得
    const remainingTasks = plan.tasks.filter((t) => t.date >= today);

    try {
      const res = await fetch("/api/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          remainingTasks,
          incompleteDates,
          settings: plan.settings,
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);

      // ローカルのプランを更新
      const updatedPlan: StudyPlan = {
        ...plan,
        tasks: [
          ...plan.tasks.filter((t) => t.date < today),
          ...data.tasks,
        ],
      };
      storage.savePlan(updatedPlan);
      setPlan(updatedPlan);
      setRescheduleNote("リスケ完了！Notionも更新されました。");
    } catch (e: any) {
      setRescheduleNote(`エラー: ${e.message}`);
    } finally {
      setRescheduling(false);
    }
  };

  if (!plan || !todayTask) {
    return (
      <div style={{ maxWidth: 680, margin: "0 auto", padding: "32px 20px" }}>
        <div className="card" style={{ textAlign: "center", padding: "40px 20px" }}>
          <div style={{ color: "var(--muted)", marginBottom: 20 }}>
            {!plan ? "プランが見つかりません" : `今日（${today}）のタスクはありません`}
          </div>
          <Link href="/" className="btn btn-primary" style={{ textDecoration: "none" }}>
            設定に戻る
          </Link>
        </div>
      </div>
    );
  }

  const exam = new Date(plan.settings.examDate);
  const daysLeft = Math.ceil((exam.getTime() - Date.now()) / 86400000);

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "32px 20px 80px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: "var(--accent)", letterSpacing: ".12em", marginBottom: 6 }}>
            TODAY'S CHECKIN
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 500 }}>{today}</h1>
          <div style={{ color: "var(--muted)", fontSize: 13 }}>{todayTask.dayOfWeek}曜日</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="mono" style={{ fontSize: 28, fontWeight: 500, color: daysLeft <= 14 ? "var(--red)" : "var(--accent)" }}>
            {daysLeft}
          </div>
          <div style={{ fontSize: 11, color: "var(--muted)" }}>days left</div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>試験 {plan.settings.examDate}</div>
        </div>
      </div>

      {/* 今日のタスク */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontWeight: 500 }}>今日のタスク</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ fontSize: 13, color: "var(--muted)" }}>
              {Math.round(todayTask.totalMinutes / 60 * 10) / 10}h
            </div>
            <div className={`badge ${completionRate >= 80 ? "badge-green" : completionRate >= 50 ? "badge-amber" : "badge-gray"}`}>
              {completionRate}%
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {todayTask.tasks.map((task, i) => (
            <label
              key={i}
              style={{
                display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px",
                background: checked[i] ? "rgba(76,222,138,.06)" : "var(--surface2)",
                border: `0.5px solid ${checked[i] ? "rgba(76,222,138,.2)" : "var(--border)"}`,
                borderRadius: 6, cursor: "pointer", transition: "all .15s",
              }}
            >
              <input
                type="checkbox"
                checked={checked[i]}
                onChange={(e) => {
                  const next = [...checked];
                  next[i] = e.target.checked;
                  setChecked(next);
                }}
                style={{ marginTop: 2, accentColor: "var(--accent)", width: 16, height: 16, flexShrink: 0 }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: 13, color: checked[i] ? "var(--muted)" : "var(--text)", textDecoration: checked[i] ? "line-through" : "none" }}>
                  {task.bookName}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{task.description}</div>
              </div>
              <div className="mono" style={{ fontSize: 11, color: "var(--muted)", whiteSpace: "nowrap" }}>
                {task.estimatedMinutes}分
              </div>
            </label>
          ))}
        </div>

        {/* 進捗バー */}
        <div style={{ marginTop: 16 }}>
          <div style={{ height: 4, background: "var(--surface2)", borderRadius: 2, overflow: "hidden" }}>
            <div style={{
              height: "100%", borderRadius: 2, background: "var(--accent)",
              width: `${completionRate}%`, transition: "width .3s",
            }} />
          </div>
        </div>
      </div>

      {/* メモ */}
      <div className="card" style={{ marginBottom: 16 }}>
        <label className="field-label">今日の振り返りメモ</label>
        <textarea
          className="input"
          rows={3}
          placeholder="気づきやミスのパターンなど..."
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          style={{ resize: "vertical" }}
        />
      </div>

      {/* Save / Reschedule */}
      <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ flex: 1 }}>
          {saving ? "保存中..." : saved ? "✓ 保存済み（再保存）" : "今日の進捗を保存"}
        </button>
        {completionRate < 80 && saved && (
          <button
            className="btn"
            onClick={handleReschedule}
            disabled={rescheduling}
            style={{ border: "0.5px solid rgba(240,192,64,.4)", color: "var(--amber)" }}
          >
            {rescheduling ? "リスケ中..." : "⟳ 自動リスケ"}
          </button>
        )}
      </div>

      {rescheduleNote && (
        <div style={{
          padding: "10px 14px", borderRadius: 4, fontSize: 13,
          background: rescheduleNote.startsWith("エラー") ? "rgba(255,95,95,.1)" : "rgba(200,240,76,.08)",
          border: `0.5px solid ${rescheduleNote.startsWith("エラー") ? "rgba(255,95,95,.3)" : "rgba(200,240,76,.2)"}`,
          color: rescheduleNote.startsWith("エラー") ? "var(--red)" : "var(--accent)",
          marginBottom: 20,
        }}>
          {rescheduleNote}
        </div>
      )}

      {/* 直近の進捗 */}
      {recentCheckins.length > 0 && (
        <div className="card">
          <div className="mono" style={{ fontSize: 11, color: "var(--muted)", marginBottom: 12 }}>直近の記録</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {recentCheckins.map((c) => (
              <div key={c.date} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0", borderBottom: "0.5px solid var(--border)" }}>
                <span style={{ fontSize: 13, color: "var(--muted)" }}>{c.date}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {c.rescheduled && <span className="badge badge-amber">リスケ済</span>}
                  <span className={`badge ${c.completionRate >= 80 ? "badge-green" : c.completionRate >= 50 ? "badge-amber" : "badge-red"}`}>
                    {c.completionRate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Nav */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
        <Link href="/" style={{ textDecoration: "none" }}>
          <button className="btn" style={{ fontSize: 12 }}>← 設定</button>
        </Link>
        <Link href="/plan" style={{ textDecoration: "none" }}>
          <button className="btn" style={{ fontSize: 12 }}>プラン全体を見る →</button>
        </Link>
      </div>
    </div>
  );
}
