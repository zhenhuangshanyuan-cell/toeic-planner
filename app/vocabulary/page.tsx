"use client";
import { useState, useEffect } from "react";
import { storage } from "@/lib/storage";
import type { VocabWord } from "@/types/extra";
import { nanoid } from "nanoid";

const MASTERY_COLORS = { "未習": "badge-red", "学習中": "badge-amber", "習得済み": "badge-green" };
const PARTS_OF_SPEECH = ["名詞","動詞","形容詞","副詞","前置詞","その他"] as const;
const EXAM_PARTS = ["Part 5","Part 6","Part 7","その他"] as const;
const MASTERIES = ["未習","学習中","習得済み"] as const;

const empty = (): Omit<VocabWord,"id"> => ({
  word: "", meaning: "", example: "", partOfSpeech: "名詞",
  examPart: "Part 5", mastery: "未習", reviewFlag: false,
  addedAt: new Date().toISOString().split("T")[0],
});

export default function VocabularyPage() {
  const [words, setWords] = useState<VocabWord[]>([]);
  const [form, setForm] = useState(empty());
  const [adding, setAdding] = useState(false);
  const [filterMastery, setFilterMastery] = useState<string>("all");
  const [filterPart, setFilterPart] = useState<string>("all");
  const [flashcard, setFlashcard] = useState<VocabWord | null>(null);
  const [flashcardFlipped, setFlashcardFlipped] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => { setWords(storage.getAllVocab()); }, []);

  const save = () => {
    if (!form.word || !form.meaning) return;
    const w: VocabWord = { ...form, id: nanoid() };
    storage.saveVocabWord(w);
    setWords(storage.getAllVocab());
    setForm(empty());
    setAdding(false);
  };

  const updateMastery = (id: string, mastery: VocabWord["mastery"]) => {
    const w = words.find(x => x.id === id);
    if (!w) return;
    storage.saveVocabWord({ ...w, mastery });
    setWords(storage.getAllVocab());
  };

  const del = (id: string) => { storage.deleteVocabWord(id); setWords(storage.getAllVocab()); };

  const filtered = words.filter(w => {
    if (filterMastery !== "all" && w.mastery !== filterMastery) return false;
    if (filterPart !== "all" && w.examPart !== filterPart) return false;
    if (search && !w.word.toLowerCase().includes(search.toLowerCase()) && !w.meaning.includes(search)) return false;
    return true;
  });

  const reviewWords = words.filter(w => w.reviewFlag || w.mastery !== "習得済み");

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "28px 20px 80px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: "var(--accent)", letterSpacing: ".12em", marginBottom: 6 }}>VOCABULARY</div>
          <h1 style={{ fontSize: 22, fontWeight: 500 }}>単語帳</h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {reviewWords.length > 0 && (
            <button className="btn" onClick={() => { setFlashcard(reviewWords[Math.floor(Math.random()*reviewWords.length)]); setFlashcardFlipped(false); }}>
              フラッシュカード
            </button>
          )}
          <button className="btn btn-primary" onClick={() => setAdding(!adding)}>
            {adding ? "キャンセル" : "＋ 単語を追加"}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 16 }}>
        {(["未習","学習中","習得済み"] as const).map(m => (
          <div key={m} style={{ background: "var(--surface)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "12px 14px" }}>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>{m}</div>
            <div style={{ fontSize: 22, fontWeight: 500 }}>{words.filter(w => w.mastery === m).length}</div>
            <div style={{ fontSize: 11, color: "var(--muted)" }}>/ {words.length}語</div>
          </div>
        ))}
      </div>

      {/* Flashcard */}
      {flashcard && (
        <div style={{ marginBottom: 16 }}>
          <div className="card" style={{ textAlign: "center", padding: "32px 20px", cursor: "pointer", minHeight: 160 }}
            onClick={() => setFlashcardFlipped(!flashcardFlipped)}>
            {!flashcardFlipped ? (
              <div>
                <div style={{ fontSize: 28, fontWeight: 500, marginBottom: 8 }}>{flashcard.word}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>タップして意味を確認</div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>{flashcard.meaning}</div>
                {flashcard.example && <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16 }}>{flashcard.example}</div>}
                <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                  {(["未習","学習中","習得済み"] as const).map(m => (
                    <button key={m} className="btn" style={{ fontSize: 12, padding: "5px 12px" }}
                      onClick={(e) => { e.stopPropagation(); updateMastery(flashcard.id, m); const next = reviewWords.filter(w => w.id !== flashcard.id); setFlashcard(next.length > 0 ? next[Math.floor(Math.random()*next.length)] : null); setFlashcardFlipped(false); }}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button onClick={() => setFlashcard(null)} style={{ display: "block", margin: "8px auto 0", background: "none", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: 12 }}>閉じる</button>
        </div>
      )}

      {/* Add form */}
      {adding && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="mono" style={{ fontSize: 11, color: "var(--accent)", marginBottom: 16 }}>新規単語</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div><label className="field-label">単語</label><input className="input" value={form.word} onChange={e => setForm({...form, word: e.target.value})} placeholder="e.g. accommodate" /></div>
            <div><label className="field-label">意味</label><input className="input" value={form.meaning} onChange={e => setForm({...form, meaning: e.target.value})} placeholder="収容する、対応する" /></div>
          </div>
          <div style={{ marginBottom: 12 }}><label className="field-label">例文</label><input className="input" value={form.example} onChange={e => setForm({...form, example: e.target.value})} placeholder="The hotel can accommodate 200 guests." /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div><label className="field-label">品詞</label>
              <select className="input" value={form.partOfSpeech} onChange={e => setForm({...form, partOfSpeech: e.target.value as any})}>
                {PARTS_OF_SPEECH.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div><label className="field-label">出題パート</label>
              <select className="input" value={form.examPart} onChange={e => setForm({...form, examPart: e.target.value as any})}>
                {EXAM_PARTS.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div><label className="field-label">習熟度</label>
              <select className="input" value={form.mastery} onChange={e => setForm({...form, mastery: e.target.value as any})}>
                {MASTERIES.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button className="btn btn-primary" onClick={save}>保存</button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <input className="input" style={{ maxWidth: 200, fontSize: 13 }} placeholder="単語・意味で検索" value={search} onChange={e => setSearch(e.target.value)} />
        {["all","未習","学習中","習得済み"].map(m => (
          <button key={m} className="btn" onClick={() => setFilterMastery(m)}
            style={{ fontSize: 12, padding: "5px 12px", background: filterMastery === m ? "var(--accent)" : "var(--surface)", color: filterMastery === m ? "#0f0f0f" : "var(--muted)", borderColor: filterMastery === m ? "var(--accent)" : "var(--border)" }}>
            {m === "all" ? "すべて" : m}
          </button>
        ))}
      </div>

      {/* Word list */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "40px 20px", color: "var(--muted)" }}>
          {words.length === 0 ? "まだ単語が登録されていません" : "条件に一致する単語がありません"}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {filtered.map(w => (
            <div key={w.id} className="card" style={{ padding: "12px 14px" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 15, fontWeight: 500 }}>{w.word}</span>
                    <span className="badge badge-gray" style={{ fontSize: 10 }}>{w.partOfSpeech}</span>
                    <span className="badge badge-gray" style={{ fontSize: 10 }}>{w.examPart}</span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: w.example ? 4 : 0 }}>{w.meaning}</div>
                  {w.example && <div style={{ fontSize: 12, color: "var(--muted2)", fontStyle: "italic" }}>{w.example}</div>}
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
                  <span className={`badge ${MASTERY_COLORS[w.mastery]}`} style={{ cursor: "pointer" }}
                    onClick={() => { const next = MASTERIES[(MASTERIES.indexOf(w.mastery)+1)%3]; updateMastery(w.id, next); }}>
                    {w.mastery}
                  </span>
                  <button onClick={() => del(w.id)} style={{ background: "none", border: "none", color: "var(--muted2)", cursor: "pointer", fontSize: 13 }}>×</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
