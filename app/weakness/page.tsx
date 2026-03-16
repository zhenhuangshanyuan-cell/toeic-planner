"use client";
import { useState, useEffect } from "react";
import { storage } from "@/lib/storage";
import type { WeaknessRecord } from "@/types/extra";

const PRIORITIES = ["高","中","低"] as const;
const PRIORITY_COLORS = { "高": "badge-red", "中": "badge-amber", "低": "badge-green" };

function BarChart({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.round((value / max) * 100);
  const color = pct >= 75 ? "#4cde8a" : pct >= 55 ? "#f0c040" : "#ff5f5f";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ flex: 1, height: 8, background: "var(--surface2)", borderRadius: 4, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4, transition: "width .5s ease" }} />
      </div>
      <span className="mono" style={{ fontSize: 12, color: "var(--text)", width: 36, textAlign: "right" }}>{value}%</span>
    </div>
  );
}

export default function WeaknessPage() {
  const [records, setRecords] = useState<WeaknessRecord[]>([]);
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => { setRecords(storage.getWeakness()); }, []);

  const update = (part: string, field: keyof WeaknessRecord, value: any) => {
    const updated = records.map(r => r.part === part ? { ...r, [field]: value, updatedAt: new Date().toISOString().split("T")[0] } : r);
    setRecords(updated);
    storage.saveWeakness(updated);
  };

  const sorted = [...records].sort((a, b) => a.accuracy - b.accuracy);
  const weakest = sorted[0];
  const avgAccuracy = records.length ? Math.round(records.reduce((s, r) => s + r.accuracy, 0) / records.length) : 0;
  const highPriority = records.filter(r => r.priority === "高").length;

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "28px 20px 80px" }}>
      <div style={{ marginBottom: 24 }}>
        <div className="mono" style={{ fontSize: 11, color: "var(--accent)", letterSpacing: ".12em", marginBottom: 6 }}>WEAKNESS</div>
        <h1 style={{ fontSize: 22, fontWeight: 500 }}>弱点分析</h1>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 20 }}>
        <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>平均正答率</div>
          <div style={{ fontSize: 26, fontWeight: 500 }}>{avgAccuracy}%</div>
        </div>
        <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>最弱パート</div>
          <div style={{ fontSize: 20, fontWeight: 500 }}>{weakest?.part ?? "—"}</div>
          <div style={{ fontSize: 11, color: "var(--red)", marginTop: 4 }}>{weakest?.accuracy ?? 0}%</div>
        </div>
        <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>優先度「高」</div>
          <div style={{ fontSize: 26, fontWeight: 500 }}>{highPriority}パート</div>
        </div>
      </div>

      {/* Overview chart */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 16 }}>パート別正答率</div>
        {records.map(r => (
          <div key={r.part} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <span style={{ fontSize: 12, color: "var(--muted)", width: 52, flexShrink: 0 }}>{r.part}</span>
            <div style={{ flex: 1 }}><BarChart value={r.accuracy} /></div>
            <span className={`badge ${PRIORITY_COLORS[r.priority]}`} style={{ flexShrink: 0, cursor: "pointer" }}
              onClick={() => { const next = PRIORITIES[(PRIORITIES.indexOf(r.priority)+1)%3]; update(r.part, "priority", next); }}>
              {r.priority}
            </span>
          </div>
        ))}
      </div>

      {/* Detail cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {sorted.map(r => (
          <div key={r.part} className="card" style={{ border: r.priority === "高" ? "0.5px solid rgba(255,95,95,.3)" : "0.5px solid var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontWeight: 500, fontSize: 15 }}>{r.part}</span>
                <span className={`badge ${PRIORITY_COLORS[r.priority]}`}>{r.priority}</span>
              </div>
              <button className="btn" style={{ fontSize: 11, padding: "4px 10px" }} onClick={() => setEditing(editing === r.part ? null : r.part)}>
                {editing === r.part ? "閉じる" : "編集"}
              </button>
            </div>

            {editing === r.part ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div>
                  <label className="field-label">正答率 (%)</label>
                  <input className="input" type="number" min={0} max={100} value={r.accuracy}
                    onChange={e => update(r.part, "accuracy", Number(e.target.value))} style={{ maxWidth: 120 }} />
                </div>
                <div>
                  <label className="field-label">優先度</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    {PRIORITIES.map(p => (
                      <button key={p} onClick={() => update(r.part, "priority", p)}
                        style={{ padding: "4px 12px", borderRadius: 4, border: "0.5px solid", fontSize: 12, cursor: "pointer", background: r.priority === p ? "rgba(200,240,76,.15)" : "var(--surface2)", borderColor: r.priority === p ? "var(--accent)" : "var(--border)", color: r.priority === p ? "var(--accent)" : "var(--muted)" }}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="field-label">ミスパターン</label>
                  <textarea className="input" rows={2} value={r.missPattern}
                    onChange={e => update(r.part, "missPattern", e.target.value)}
                    placeholder="例: 選択肢を読む時間が足りない、語彙力不足..."
                    style={{ resize: "vertical" }} />
                </div>
                <div>
                  <label className="field-label">対策アクション</label>
                  <textarea className="input" rows={2} value={r.action}
                    onChange={e => update(r.part, "action", e.target.value)}
                    placeholder="例: 毎日10問ずつ解いて速読力を鍛える..."
                    style={{ resize: "vertical" }} />
                </div>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: 8 }}><BarChart value={r.accuracy} /></div>
                {r.missPattern && (
                  <div style={{ marginBottom: 6 }}>
                    <span style={{ fontSize: 11, color: "var(--muted)" }}>ミスパターン: </span>
                    <span style={{ fontSize: 13 }}>{r.missPattern}</span>
                  </div>
                )}
                {r.action && (
                  <div>
                    <span style={{ fontSize: 11, color: "var(--muted)" }}>対策: </span>
                    <span style={{ fontSize: 13, color: "var(--accent-dim)" }}>{r.action}</span>
                  </div>
                )}
                {!r.missPattern && !r.action && (
                  <div style={{ fontSize: 12, color: "var(--muted2)" }}>編集ボタンから内容を入力してください</div>
                )}
              </div>
            )}
            <div style={{ marginTop: 8, fontSize: 11, color: "var(--muted2)" }}>更新: {r.updatedAt}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
