export type MockLog = {
  id: string;
  date: string;
  totalScore: number;
  listening: number;
  reading: number;
  material: string;
  finishedInTime: boolean;
  memo: string;
  weakParts: string[];
};

export type VocabWord = {
  id: string;
  word: string;
  meaning: string;
  example: string;
  partOfSpeech: "名詞" | "動詞" | "形容詞" | "副詞" | "前置詞" | "その他";
  examPart: "Part 5" | "Part 6" | "Part 7" | "その他";
  mastery: "未習" | "学習中" | "習得済み";
  reviewFlag: boolean;
  addedAt: string;
};

export type WeaknessRecord = {
  part: string;
  accuracy: number;
  missPattern: string;
  priority: "高" | "中" | "低";
  action: string;
  updatedAt: string;
};
