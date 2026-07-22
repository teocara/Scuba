export interface Lesson {
  id: string;
  title: string;
  paragraphs: string[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface Module {
  id: string;
  title: string;
  emoji: string;
  summary: string;
  lessons: Lesson[];
  quiz: QuizQuestion[];
}

export interface Skill {
  id: string;
  title: string;
  category: "Acque Confinate" | "Acque Libere" | "Forma Fisica";
  description: string;
}

export interface ModuleProgress {
  lessonsRead: string[];
  bestQuizScore: number | null;
  quizAttempts: number;
}

export interface SkillProgress {
  completed: boolean;
  completedAt: string | null;
}

export interface ProgressState {
  modules: Record<string, ModuleProgress>;
  skills: Record<string, SkillProgress>;
}
