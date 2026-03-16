"use client";
import { useState, useEffect } from "react";
import { storage } from "@/lib/storage";
import type { MockLog } from "@/types/extra";
import { nanoid } from "nanoid";

const PARTS = ["Part 1","Part 2","Part 3","Part 4","Part 5","Part 6","Part 7"];
const MATERIALS = ["公式問題集","TEX本","TOEIC模試","その他"];

const empty = (): Omit<MockLog,"id"> => ({
  date: new Date().toISOString().split("T")[0],
  totalScore: 0, listening: 0, reading: 0,
  material: "公式問題集", finishedInTime: true, memo: "", weakParts: [],
});

export default function MockLogPage() {
  const [logs, setLogs] = useState<MockLog[]>([]);
  const [form, setForm] = useState(empty());
  const [adding, setAdding] = useState(false);

  useEffect(() => { setLogs(storage.getAllMockLogs().sort((a,b) => b.date.localeCompare(a.date))); }, []);

  const save = () => {
    if (!form.totalScore) return;
    const log: MockLog = { ...form, id: nanoid() };
    storage.saveMockLog(log);
    setLogs(storage.getAllMockLogs().sort((a,b) => b.date.localeCompare(a.date)));
    setForm(empty());
    setAdding(false);
  };

  const del = (id: string) => {
    storage.deleteMockLog(id);
    setLogs(storage.getAllMockLogs().sort((a,b) => b.date.localeCompare(a.date)));
  };

  const best = logs.length ? Math.max(...logs.map(l => l.totalScore)) : 0;
  const latest = logs[0]?.totalScore ?? 0;
  const prev = logs[1]?.totalScore ?? 0;
  const diff = latest - prev;

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "28px 20px 80px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: "var(--accent)", letterSpacing: ".12em", marginBottom: 6 }}>MOCK LOG</div>
          <h1 style={{ fontSize: 22, fontWeight: 500 }}>模試ログ</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(!adding)}>
          {adding ? "キャンセル" : "＋ 記録を追加"}
        </button>
      </div>

      {/* Stats */}
      {logs.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 20 }}>
          {[
            { label: "最新スコア", value: latest, sub: diff !== 0 ? `${diff > 0 ? "+" : ""}${diff} 前回比` : "初回" },
            { label: "自己ベスト", value: best, sub: `${logs.length}回受験` },
            { label: "平均スコア", value: Math.round(logs.reduce((s,l) => s+l.totalScore,0)/logs.length), sub: "全期間" },
          ].map(item => (
            <div key={item.label} style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>{item.label}</div>
              <div style={{ fontSize: 26, fontWeight: 500 }}>{item.value}</div>
              <div style={{ fontSize: 11, color: diff > 0 ? "var(--green)" : diff < 0 ? "var(--red)" : "var(--muted)", marginTop: 4 }}>{item.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Score chart */}
      {logs.length >= 2 && (
        <div style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "16px 18px", marginBottom: 16 }}>
          <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 16 }}>スコア推移</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 100 }}>
            {[...logs].reverse().slice(-10).map((log, i) => {
              const pct = (log.totalScore / 990) * 100;
              return (
                <div key={log.id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <div className="mono" style={{ fontSize: 9, color: "var(--muted)" }}>{log.totalScore}</div>
                  <div style={{ width: "100%", height: `${pct}px`, background: i === logs.length - 1 ? "var(--accent)" : "#534AB7", borderRadius: "3px 3px 0 0", minHeight: 4 }} />
                  <div style={{ fontSize: 9, color: "var(--muted)", transform: "rotate(-45deg)", whiteSpace: "nowrap", transformOrigin: "top left", marginTop: 4 }}>
                    {log.date.slice(5)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add form */}
      {adding && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="mono" style={{ fontSize: 11, color: "var(--accent)", marginBottom: 16 }}>新規記録</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div><label className="field-label">受験日</label><input className="input" type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></div>
            <div><label className="field-label">教材名</label>
              <select className="input" value={form.material} onChange={e => setForm({...form, material: e.target.value})}>
                {MATERIALS.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div><label className="field-label">合計スコア</label><input className="input" type="number" value={form.totalScore || ""} onChange={e => { const t = Number(e.target.value); setForm({...form, totalScore: t, listening: form.listening || Math.round(t/2), reading: form.reading || Math.round(t/2)}); }} min={0} max={990} /></div>
            <div><label className="field-label">Listening</label><input className="input" type="number" value={form.listening || ""} onChange={e => setForm({...form, listening: Number(e.target.value)})} min={0} max={495} /></div>
            <div><label className="field-label">Reading</label><input className="input" type="number" value={form.reading || ""} onChange={e => setForm({...form, reading: Number(e.target.value)})} min={0} max={495} /></div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label className="field-label">弱かったパート</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {PARTS.map(p => (
                <button key={p} onClick={() => setForm({...form, weakParts: form.weakParts.includes(p) ? form.weakParts.filter(x => x !== p) : [...form.weakParts, p]})}
                  style={{ padding: "4px 10px", borderRadius: 4, border: "0.5px solid", fontSize: 12, cursor: "pointer", background: form.weakParts.includes(p) ? "rgba(200,240,76,.15)" : "var(--surface2)", borderColor: form.weakParts.includes(p) ? "var(--accent)" : "var(--border)", color: form.weakParts.includes(p) ? "var(--accent)" : "var(--muted)" }}>
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label className="field-label">反省メモ</label>
            <textarea className="input" rows={2} value={form.memo} onChange={e => setForm({...form, memo: e.target.value})} placeholder="気づきやミスのパターンなど..." style={{ resize: "vertical" }} />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={form.finishedInTime} onChange={e => setForm({...form, finishedInTime: e.target.checked})} style={{ accentColor: "var(--accent)" }} />
              時間内に完走
            </label>
            <button className="btn btn-primary" onClick={save} style={{ marginLeft: "auto" }}>保存</button>
          </div>
        </div>
      )}

      {/* Log list */}
      {logs.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "40px 20px", color: "var(--muted)" }}>
          まだ模試の記録がありません。「＋ 記録を追加」から登録してください。
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {logs.map((log, i) => (
            <div key={log.id} className="card" style={{ padding: "14px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {i === 0 && <span className="badge badge-green">最新</span>}
                  <span style={{ fontSize: 13, color: "var(--muted)" }}>{log.date}</span>
                  <span style={{ fontSize: 12, color: "var(--muted2)" }}>{log.material}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {i > 0 && (() => { const d = log.totalScore - logs[i-1]?.totalScore; return d !== 0 ? <span className={`badge ${d > 0 ? "badge-green" : "badge-red"}`}>{d > 0 ? "+" : ""}{d}</span> : null; })()}
                  <button onClick={() => del(log.id)} style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: 14 }}>×</button>
                </div>
              </div>
              <div style={{ display: "flex", gap: 20, marginBottom: log.weakParts.length || log.memo ? 10 : 0 }}>
                <div><div style={{ fontSize: 11, color: "var(--muted)" }}>合計</div><div style={{ fontSize: 22, fontWeight: 500 }}>{log.totalScore}</div></div>
                <div><div style={{ fontSize: 11, color: "var(--muted)" }}>L</div><div style={{ fontSize: 22, fontWeight: 500, color: "var(--blue)" }}>{log.listening}</div></div>
                <div><div style={{ fontSize: 11, color: "var(--muted)" }}>R</div><div style={{ fontSize: 22, fontWeight: 500, color: "var(--amber)" }}>{log.reading}</div></div>
                {!log.finishedInTime && <span className="badge badge-red" style={{ alignSelf: "flex-end", marginBottom: 4 }}>時間切れ</span>}
              </div>
              {log.weakParts.length > 0 && <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>{log.weakParts.map(p => <span key={p} className="badge badge-amber">{p}</span>)}</div>}
              {log.memo && <div style={{ fontSize: 12, color: "var(--muted)", borderTop: "0.5px solid var(--border)", paddingTop: 8 }}>{log.memo}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
