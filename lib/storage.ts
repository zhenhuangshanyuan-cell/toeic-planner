import type { StudyPlan, CheckinRecord, Settings } from "@/types";
import type { MockLog, VocabWord, WeaknessRecord } from "@/types/extra";

const KEYS = {
  PLAN: "toeic_plan",
  CHECKINS: "toeic_checkins",
  SETTINGS: "toeic_settings",
  MOCK_LOGS: "toeic_mock_logs",
  VOCAB: "toeic_vocab",
  WEAKNESS: "toeic_weakness",
};

export const storage = {
  savePlan: (plan: StudyPlan) => localStorage.setItem(KEYS.PLAN, JSON.stringify(plan)),
  getPlan: (): StudyPlan | null => { const r = localStorage.getItem(KEYS.PLAN); return r ? JSON.parse(r) : null; },
  saveSettings: (s: Settings) => localStorage.setItem(KEYS.SETTINGS, JSON.stringify(s)),
  getSettings: (): Settings | null => { const r = localStorage.getItem(KEYS.SETTINGS); return r ? JSON.parse(r) : null; },
  saveCheckin: (record: CheckinRecord) => {
    const all = storage.getAllCheckins();
    const idx = all.findIndex((c) => c.date === record.date);
    if (idx >= 0) all[idx] = record; else all.push(record);
    localStorage.setItem(KEYS.CHECKINS, JSON.stringify(all));
  },
  getAllCheckins: (): CheckinRecord[] => { const r = localStorage.getItem(KEYS.CHECKINS); return r ? JSON.parse(r) : []; },
  getCheckin: (date: string): CheckinRecord | null => storage.getAllCheckins().find((c) => c.date === date) ?? null,
  saveMockLog: (log: MockLog) => {
    const all = storage.getAllMockLogs();
    const idx = all.findIndex((l) => l.id === log.id);
    if (idx >= 0) all[idx] = log; else all.push(log);
    localStorage.setItem(KEYS.MOCK_LOGS, JSON.stringify(all));
  },
  getAllMockLogs: (): MockLog[] => { const r = localStorage.getItem(KEYS.MOCK_LOGS); return r ? JSON.parse(r) : []; },
  deleteMockLog: (id: string) => { localStorage.setItem(KEYS.MOCK_LOGS, JSON.stringify(storage.getAllMockLogs().filter((l) => l.id !== id))); },
  saveVocabWord: (word: VocabWord) => {
    const all = storage.getAllVocab();
    const idx = all.findIndex((w) => w.id === word.id);
    if (idx >= 0) all[idx] = word; else all.push(word);
    localStorage.setItem(KEYS.VOCAB, JSON.stringify(all));
  },
  getAllVocab: (): VocabWord[] => { const r = localStorage.getItem(KEYS.VOCAB); return r ? JSON.parse(r) : []; },
  deleteVocabWord: (id: string) => { localStorage.setItem(KEYS.VOCAB, JSON.stringify(storage.getAllVocab().filter((w) => w.id !== id))); },
  saveWeakness: (records: WeaknessRecord[]) => localStorage.setItem(KEYS.WEAKNESS, JSON.stringify(records)),
  getWeakness: (): WeaknessRecord[] => {
    const r = localStorage.getItem(KEYS.WEAKNESS);
    if (r) return JSON.parse(r);
    return ["Part 1","Part 2","Part 3","Part 4","Part 5","Part 6","Part 7"].map((p) => ({
      part: p, accuracy: 0, missPattern: "", priority: "中" as const, action: "", updatedAt: new Date().toISOString().split("T")[0],
    }));
  },
  clear: () => Object.values(KEYS).forEach((k) => localStorage.removeItem(k)),
};
