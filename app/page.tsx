"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { storage } from "@/lib/storage";
import type { Settings, Book } from "@/types";
import { nanoid } from "nanoid";

const SCORE_OPTIONS = [600, 700, 730, 800, 860, 900, 990];
const CATEGORIES = ["模試・問題集", "単語帳", "文法", "リスニング", "リーディング"] as const;

export default function SettingsPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Form state
  const [examDate, setExamDate] = useState("");
  const [targetScore, setTargetScore] = useState(800);
  const [currentScore, setCurrentScore] = useState("");
  const [weekdayHours, setWeekdayHours] = useState(1.5);
  const [weekendHours, setWeekendHours] = useState(3);
  const [books, setBooks] = useState<Book[]>([]);

  // Book form
  const [bookName, setBookName] = useState("");
  const [bookPages, setBookPages] = useState("");
  const [bookLaps, setBookLaps] = useState(2);
  const [bookCat, setBookCat] = useState<Book["category"]>("模試・問題集");

  // 60日後をデフォルト試験日に
  useEffect(() => {
    const d = new Date();
    d.setDate(d.getDate() + 60);
    setExamDate(d.toISOString().split("T")[0]);

    const saved = storage.getSettings();
    if (saved) {
      setExamDate(saved.examDate);
      setTargetScore(saved.targetScore);
      setCurrentScore(saved.currentScore?.toString() ?? "");
      setWeekdayHours(saved.weekdayHours);
      setWeekendHours(saved.weekendHours);
      setBooks(saved.books);
    }
  }, []);

  const addBook = () => {
    if (!bookName || !bookPages) return;
    setBooks((b) => [
      ...b,
      { id: nanoid(), name: bookName, pages: parseInt(bookPages), laps: bookLaps, category: bookCat },
    ]);
    setBookName("");
    setBookPages("");
  };

  const removeBook = (id: string) => setBooks((b) => b.filter((x) => x.id !== id));

  const daysLeft = examDate
    ? Math.ceil((new Date(examDate).getTime() - Date.now()) / 86400000)
    : 0;

  const handleGenerate = async () => {
    if (!examDate || daysLeft <= 0) { setError("試験日を正しく設定してください"); return; }
    if (books.length === 0) { setError("教材を1冊以上登録してください"); return; }
    setError("");
    setLoading(true);

    const settings: Settings = {
      examDate,
      targetScore,
      currentScore: currentScore ? parseInt(currentScore) : null,
      weekdayHours,
      weekendHours,
      books,
    };

    storage.saveSettings(settings);

    try {
      const res = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      storage.savePlan(data.plan);
      router.push("/checkin");
    } catch (e: any) {
      setError(e.message || "プランの生成に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  const STEPS = ["基本設定", "教材登録", "生成"];

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "32px 20px 80px" }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div className="mono" style={{ fontSize: 11, color: "var(--accent)", letterSpacing: ".12em", marginBottom: 8 }}>
          TOEIC STUDY PLANNER
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 500, letterSpacing: "-.02em" }}>逆算学習プランナー</h1>
        <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
          試験日・教材を登録するだけで、毎日のタスクをAIが自動生成しNotionに書き込みます
        </p>
      </div>

      {/* Step nav */}
      <div style={{ display: "flex", gap: 0, marginBottom: 32, border: "0.5px solid var(--border)", borderRadius: 6, overflow: "hidden" }}>
        {STEPS.map((s, i) => (
          <button
            key={i}
            onClick={() => setStep(i)}
            className="mono"
            style={{
              flex: 1, padding: "9px 4px", background: step === i ? "var(--accent)" : "var(--surface)",
              border: "none", borderRight: i < 2 ? "0.5px solid var(--border)" : "none",
              color: step === i ? "#0f0f0f" : "var(--muted)", fontSize: 11, cursor: "pointer",
              fontWeight: step === i ? 500 : 400, transition: ".15s",
            }}
          >
            0{i + 1} {s}
          </button>
        ))}
      </div>

      {/* Step 0: 基本設定 */}
      {step === 0 && (
        <div className="card">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div>
              <label className="field-label">試験日</label>
              <input className="input" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
              {daysLeft > 0 && (
                <div className="mono" style={{ fontSize: 11, color: "var(--accent)", marginTop: 4 }}>
                  残り {daysLeft} 日
                </div>
              )}
            </div>
            <div>
              <label className="field-label">目標スコア</label>
              <select className="input" value={targetScore} onChange={(e) => setTargetScore(Number(e.target.value))}>
                {SCORE_OPTIONS.map((s) => <option key={s} value={s}>{s}点</option>)}
              </select>
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label className="field-label">現在のスコア（任意）</label>
            <input className="input" type="number" placeholder="例: 650" value={currentScore}
              onChange={(e) => setCurrentScore(e.target.value)} min={0} max={990} style={{ maxWidth: 200 }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
            <div>
              <label className="field-label">平日の学習時間（h）</label>
              <input className="input" type="number" value={weekdayHours} step={0.5} min={0.5} max={8}
                onChange={(e) => setWeekdayHours(Number(e.target.value))} />
            </div>
            <div>
              <label className="field-label">休日の学習時間（h）</label>
              <input className="input" type="number" value={weekendHours} step={0.5} min={0.5} max={12}
                onChange={(e) => setWeekendHours(Number(e.target.value))} />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button className="btn btn-primary" onClick={() => setStep(1)}>次へ →</button>
          </div>
        </div>
      )}

      {/* Step 1: 教材登録 */}
      {step === 1 && (
        <div>
          {/* 登録済み教材 */}
          {books.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              {books.map((b) => (
                <div key={b.id} className="card" style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{b.name}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 2 }}>
                      {b.category} ・ {b.pages.toLocaleString()}ページ ・ {b.laps}周
                    </div>
                  </div>
                  <button className="btn btn-danger" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => removeBook(b.id)}>
                    削除
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 追加フォーム */}
          <div className="card" style={{ border: "0.5px dashed var(--border)" }}>
            <div style={{ marginBottom: 12 }}>
              <label className="field-label">教材名</label>
              <input className="input" type="text" placeholder="例: 公式問題集 Vol.10" value={bookName}
                onChange={(e) => setBookName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addBook()} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div>
                <label className="field-label">総ページ数 / 問題数</label>
                <input className="input" type="number" placeholder="例: 340" value={bookPages}
                  onChange={(e) => setBookPages(e.target.value)} />
              </div>
              <div>
                <label className="field-label">目標周回数</label>
                <input className="input" type="number" value={bookLaps} min={1} max={10}
                  onChange={(e) => setBookLaps(Number(e.target.value))} />
              </div>
              <div>
                <label className="field-label">カテゴリ</label>
                <select className="input" value={bookCat} onChange={(e) => setBookCat(e.target.value as Book["category"])}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <button className="btn" onClick={addBook}>＋ 教材を追加</button>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 }}>
            <button className="btn" onClick={() => setStep(0)}>← 戻る</button>
            <button className="btn btn-primary" onClick={() => setStep(2)} disabled={books.length === 0}>
              確認へ →
            </button>
          </div>
        </div>
      )}

      {/* Step 2: 確認・生成 */}
      {step === 2 && (
        <div className="card">
          <div className="mono" style={{ fontSize: 11, color: "var(--accent)", marginBottom: 16 }}>確認</div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 20 }}>
            {[
              { label: "試験日", value: examDate },
              { label: "目標スコア", value: `${targetScore}点` },
              { label: "残り日数", value: `${daysLeft}日` },
              { label: "平日", value: `${weekdayHours}h/日` },
              { label: "休日", value: `${weekendHours}h/日` },
              { label: "教材数", value: `${books.length}冊` },
            ].map((item) => (
              <div key={item.label} style={{ background: "var(--surface2)", borderRadius: 6, padding: "10px 12px" }}>
                <div className="mono" style={{ fontSize: 10, color: "var(--muted)", marginBottom: 4 }}>{item.label}</div>
                <div style={{ fontSize: 16, fontWeight: 500 }}>{item.value}</div>
              </div>
            ))}
          </div>

          <div style={{ marginBottom: 20 }}>
            <div className="mono" style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>登録教材</div>
            {books.map((b) => (
              <div key={b.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "0.5px solid var(--border)", fontSize: 13 }}>
                <span>{b.name}</span>
                <span style={{ color: "var(--muted)" }}>{b.pages}p × {b.laps}周</span>
              </div>
            ))}
          </div>

          {error && (
            <div style={{ background: "rgba(255,95,95,.1)", border: "0.5px solid rgba(255,95,95,.3)", borderRadius: 4, padding: "10px 14px", fontSize: 13, color: "var(--red)", marginBottom: 16 }}>
              {error}
            </div>
          )}

          <div style={{ background: "rgba(200,240,76,.05)", border: "0.5px solid rgba(200,240,76,.2)", borderRadius: 4, padding: "10px 14px", fontSize: 12, color: "var(--muted)", marginBottom: 20 }}>
            Claude APIでプランを生成し、Notionの学習計画DBに自動書き込みします（数十秒かかります）
          </div>

          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <button className="btn" onClick={() => setStep(1)}>← 戻る</button>
            <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
              {loading ? "生成中..." : "プランを生成してNotionに保存 →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
