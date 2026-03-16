"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { storage } from "@/lib/storage";
import type { StudyPlan, CheckinRecord } from "@/types";
import type { MockLog, WeaknessRecord } from "@/types/extra";
import Link from "next/link";

function getBarColor(pct: number) {
  if (pct >= 75) return "#4cde8a";
  if (pct >= 55) return "#f0c040";
  return "#ff5f5f";
}

export default function DashboardPage() {
  const router = useRouter();
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [today, setToday] = useState("");
  const [daysLeft, setDaysLeft] = useState(0);
  const [weekHours, setWeekHours] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [mockLogs, setMockLogs] = useState<MockLog[]>([]);
  const [weakness, setWeakness] = useState<WeaknessRecord[]>([]);
  const [checkins, setCheckins] = useState<CheckinRecord[]>([]);

  useEffect(() => {
    const p = storage.getPlan();
    if (!p) { router.push("/"); return; }
    setPlan(p);
    const todayStr = new Date().toISOString().split("T")[0];
    setToday(todayStr);
    const exam = new Date(p.settings.examDate);
    setDaysLeft(Math.ceil((exam.getTime() - Date.now()) / 86400000));
    const allCheckins = storage.getAllCheckins();
    setCheckins(allCheckins);
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekStr = weekStart.toISOString().split("T")[0];
    const wh = allCheckins.filter(c => c.date >= weekStr).reduce((s, c) => {
      const task = p.tasks.find(t => t.date === c.date);
      return s + (task ? (task.totalMinutes / 60) * (c.completionRate / 100) : 0);
    }, 0);
    setWeekHours(Math.round(wh * 10) / 10);
    let streak = 0;
    for (const c of [...allCheckins].sort((a,b) => b.date.localeCompare(a.date))) {
      if (c.completionRate >= 50) streak++; else break;
    }
    setStreakDays(streak);
    setMockLogs(storage.getAllMockLogs().sort((a,b) => b.date.localeCompare(a.date)));
    setWeakness(storage.getWeakness());
  }, [router]);

  if (!plan) return null;

  const todayTask = plan.tasks.find(t => t.date === today);
  const todayCheckin = checkins.find(c => c.date === today);
  const todayCompleted = todayCheckin?.completedTaskIds?.length ?? 0;
  const todayTotal = todayTask?.tasks.length ?? 0;
  const latestMock = mockLogs[0];
  const prevMock = mockLogs[1];
  const scoreDiff = latestMock && prevMock ? latestMock.totalScore - prevMock.totalScore : null;
  const partScores = weakness.filter(w => w.accuracy > 0).map(w => ({ part: w.part, pct: w.accuracy }));
  const weakestPart = [...weakness].sort((a,b) => a.accuracy - b.accuracy)[0];
  const examDate = plan.settings.examDate;
  const startDate = plan.generatedAt.split("T")[0];
  const totalDays = Math.ceil((new Date(examDate).getTime() - new Date(startDate).getTime()) / 86400000);
  const progressPct = Math.max(0, Math.min(100, Math.round(((totalDays - daysLeft) / totalDays) * 100)));
  const targetWeekHours = plan.settings.weekdayHours * 5 + plan.settings.weekendHours * 2;

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "28px 20px 80px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: "var(--accent)", letterSpacing: ".12em", marginBottom: 4 }}>DASHBOARD</div>
          <h1 style={{ fontSize: 20, fontWeight: 500 }}>{today}</h1>
        </div>
        <Link href="/checkin" style={{ textDecoration: "none" }}>
          <button className="btn btn-primary" style={{ fontSize: 13 }}>今日のチェックイン →</button>
        </Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 10, marginBottom: 14 }}>
        {[
          { label: "最新スコア", value: latestMock ? `${latestMock.totalScore}` : "—", sub: scoreDiff !== null ? `${scoreDiff > 0 ? "+" : ""}${scoreDiff} 前回比` : "未受験", color: scoreDiff && scoreDiff > 0 ? "var(--green)" : scoreDiff && scoreDiff < 0 ? "var(--red)" : "var(--muted)" },
          { label: "目標スコア", value: `${plan.settings.targetScore}`, sub: latestMock ? `あと ${plan.settings.targetScore - latestMock.totalScore}点` : "未設定", color: "var(--muted)" },
          { label: "今週の学習時間", value: `${weekHours}h`, sub: `目標 ${targetWeekHours}h`, color: weekHours >= targetWeekHours ? "var(--green)" : "var(--amber)" },
          { label: "連続学習日数", value: `${streakDays}日`, sub: "継続中", color: "var(--blue)" },
        ].map(item => (
          <div key={item.label} style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "14px 16px" }}>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>{item.label}</div>
            <div style={{ fontSize: 22, fontWeight: 500 }}>{item.value}</div>
            <div style={{ fontSize: 11, color: item.color, marginTop: 4 }}>{item.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)", gap: 12, marginBottom: 12 }}>
        <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "16px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontWeight: 500, fontSize: 14 }}>パート別正答率</div>
            <Link href="/weakness" style={{ textDecoration: "none" }}><span style={{ fontSize: 11, color: "var(--accent)" }}>詳細 →</span></Link>
          </div>
          {partScores.length > 0 ? partScores.map(p => (
            <div key={p.part} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 12, color: "var(--muted)", width: 52, flexShrink: 0 }}>{p.part}</span>
              <div style={{ flex: 1, height: 6, background: "var(--surface2)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${p.pct}%`, background: getBarColor(p.pct), borderRadius: 3 }} />
              </div>
              <span style={{ fontSize: 12, width: 36, textAlign: "right", flexShrink: 0 }}>{p.pct}%</span>
            </div>
          )) : (
            <div style={{ color: "var(--muted)", fontSize: 13, textAlign: "center", padding: "20px 0" }}>
              <Link href="/weakness" style={{ color: "var(--accent)" }}>弱点分析</Link>から正答率を入力してください
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "16px 18px", flex: 1 }}>
            <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 10 }}>試験日まで</div>
            <div style={{ textAlign: "center", padding: "4px 0 10px" }}>
              <div className="mono" style={{ fontSize: 40, fontWeight: 500, color: daysLeft <= 14 ? "var(--red)" : "var(--accent)", lineHeight: 1 }}>{daysLeft}</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>日</div>
            </div>
            <div style={{ height: 6, background: "var(--surface2)", borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${progressPct}%`, background: "#534AB7", borderRadius: 3 }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
              <span>開始</span><span>試験 {examDate}</span>
            </div>
          </div>
          <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "16px 18px", flex: 1 }}>
            <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 8 }}>弱点フォーカス</div>
            {weakestPart && weakestPart.accuracy > 0 ? (
              <>
                <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 2 }}>{weakestPart.part}</div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10 }}>正答率 {weakestPart.accuracy}%</div>
              </>
            ) : (
              <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10 }}>弱点分析を入力してください</div>
            )}
            <Link href="/weakness" style={{ textDecoration: "none" }}>
              <button className="btn" style={{ fontSize: 12, width: "100%" }}>弱点分析を開く →</button>
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)", gap: 12 }}>
        <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "16px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontWeight: 500, fontSize: 14 }}>今日のタスク</div>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>{todayCompleted}/{todayTotal}</span>
          </div>
          {todayTask ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {todayTask.tasks.map((task, i) => {
                const done = todayCheckin?.completedTaskIds?.some(id => id.includes(task.bookName));
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: done ? "rgba(76,222,138,.06)" : "var(--surface2)", border: `0.5px solid ${done ? "rgba(76,222,138,.2)" : "var(--border)"}`, borderRadius: 6 }}>
                    <div style={{ width: 14, height: 14, borderRadius: 3, flexShrink: 0, background: done ? "var(--green)" : "transparent", border: done ? "none" : "1.5px solid var(--muted2)" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: done ? "var(--muted)" : "var(--text)", textDecoration: done ? "line-through" : "none" }}>{task.bookName}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{task.description}</div>
                    </div>
                    <span className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>{task.estimatedMinutes}m</span>
                  </div>
                );
              })}
              <div style={{ height: 4, background: "var(--surface2)", borderRadius: 2, overflow: "hidden", marginTop: 4 }}>
                <div style={{ height: "100%", width: `${todayTotal > 0 ? (todayCompleted/todayTotal)*100 : 0}%`, background: "var(--accent)", borderRadius: 2 }} />
              </div>
            </div>
          ) : (
            <div style={{ color: "var(--muted)", fontSize: 13, textAlign: "center", padding: "20px 0" }}>今日のタスクはありません</div>
          )}
        </div>

        <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "16px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontWeight: 500, fontSize: 14 }}>直近の模試記録</div>
            <Link href="/mock-log" style={{ textDecoration: "none" }}><span style={{ fontSize: 11, color: "var(--accent)" }}>全記録 →</span></Link>
          </div>
          {mockLogs.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {mockLogs.slice(0, 3).map((log, i) => {
                const prev = mockLogs[i+1];
                const d = prev ? log.totalScore - prev.totalScore : null;
                return (
                  <div key={log.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "0.5px solid var(--border)" }}>
                    <span style={{ fontSize: 12, color: "var(--muted)" }}>{log.date}</span>
                    <span style={{ fontSize: 15, fontWeight: 500 }}>{log.totalScore}点</span>
                    {d !== null ? <span className={`badge ${d >= 0 ? "badge-green" : "badge-red"}`}>{d >= 0 ? "+" : ""}{d}</span> : <span className="badge badge-gray">初回</span>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ color: "var(--muted)", fontSize: 13, textAlign: "center", padding: "16px 0" }}>まだ記録がありません</div>
          )}
          <Link href="/mock-log" style={{ textDecoration: "none", display: "block", marginTop: 12 }}>
            <button className="btn" style={{ fontSize: 12, width: "100%" }}>模試ログへ →</button>
          </Link>
        </div>
      </div>
    </div>
  );
}
