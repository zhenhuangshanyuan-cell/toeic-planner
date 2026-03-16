export type Book = {
  id: string;
  name: string;
  pages: number;
  laps: number;
  category: "模試・問題集" | "単語帳" | "文法" | "リスニング" | "リーディング";
};

export type Settings = {
  examDate: string;
  targetScore: number;
  currentScore: number | null;
  weekdayHours: number;
  weekendHours: number;
  books: Book[];
};

export type DailyTask = {
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  tasks: {
    bookName: string;
    description: string;
    estimatedMinutes: number;
    category: string;
  }[];
  totalMinutes: number;
  notionPageId?: string;
};

export type StudyPlan = {
  settings: Settings;
  tasks: DailyTask[];
  summary: {
    daysLeft: number;
    totalStudyHours: number;
    bookBreakdown: { name: string; hoursAllocated: number; laps: number }[];
  };
  generatedAt: string;
};

export type CheckinRecord = {
  date: string;
  completedTaskIds: string[];
  completionRate: number;
  memo: string;
  rescheduled: boolean;
};
