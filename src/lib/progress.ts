import { useCallback, useEffect, useState } from "react";
import type { ProgressState } from "../types";
import { modules } from "../data/course";
import { skills } from "../data/skills";

const STORAGE_KEY = "scuba-training-progress-v1";

function emptyState(): ProgressState {
  return { modules: {}, skills: {} };
}

function load(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as ProgressState;
    return { modules: parsed.modules ?? {}, skills: parsed.skills ?? {} };
  } catch {
    return emptyState();
  }
}

function save(state: ProgressState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let listeners: Array<(s: ProgressState) => void> = [];
let current = load();

function setState(updater: (s: ProgressState) => ProgressState) {
  current = updater(current);
  save(current);
  listeners.forEach((l) => l(current));
}

export function useProgress() {
  const [state, setLocal] = useState(current);

  useEffect(() => {
    listeners.push(setLocal);
    return () => {
      listeners = listeners.filter((l) => l !== setLocal);
    };
  }, []);

  const markLessonRead = useCallback((moduleId: string, lessonId: string) => {
    setState((s) => {
      const mod = s.modules[moduleId] ?? { lessonsRead: [], bestQuizScore: null, quizAttempts: 0 };
      if (mod.lessonsRead.includes(lessonId)) return s;
      return {
        ...s,
        modules: {
          ...s.modules,
          [moduleId]: { ...mod, lessonsRead: [...mod.lessonsRead, lessonId] },
        },
      };
    });
  }, []);

  const recordQuizScore = useCallback((moduleId: string, score: number) => {
    setState((s) => {
      const mod = s.modules[moduleId] ?? { lessonsRead: [], bestQuizScore: null, quizAttempts: 0 };
      return {
        ...s,
        modules: {
          ...s.modules,
          [moduleId]: {
            ...mod,
            bestQuizScore: mod.bestQuizScore === null ? score : Math.max(mod.bestQuizScore, score),
            quizAttempts: mod.quizAttempts + 1,
          },
        },
      };
    });
  }, []);

  const toggleSkill = useCallback((skillId: string) => {
    setState((s) => {
      const existing = s.skills[skillId];
      const completed = !existing?.completed;
      return {
        ...s,
        skills: {
          ...s.skills,
          [skillId]: { completed, completedAt: completed ? new Date().toISOString() : null },
        },
      };
    });
  }, []);

  const resetAll = useCallback(() => {
    setState(() => emptyState());
  }, []);

  return { state, markLessonRead, recordQuizScore, toggleSkill, resetAll };
}

export function moduleCompletion(state: ProgressState, moduleId: string) {
  const mod = modules.find((m) => m.id === moduleId)!;
  const progress = state.modules[moduleId];
  const lessonsRead = progress?.lessonsRead.length ?? 0;
  const lessonFraction = mod.lessons.length === 0 ? 1 : lessonsRead / mod.lessons.length;
  const quizPassed = (progress?.bestQuizScore ?? 0) >= 0.8;
  return { lessonFraction, quizPassed, bestQuizScore: progress?.bestQuizScore ?? null };
}

export function overallProgress(state: ProgressState) {
  const moduleFractions = modules.map((m) => {
    const { lessonFraction, quizPassed } = moduleCompletion(state, m.id);
    return (lessonFraction + (quizPassed ? 1 : 0)) / 2;
  });
  const moduleAvg = moduleFractions.reduce((a, b) => a + b, 0) / modules.length;

  const skillsDone = skills.filter((sk) => state.skills[sk.id]?.completed).length;
  const skillsFraction = skillsDone / skills.length;

  const overall = (moduleAvg + skillsFraction) / 2;
  return { moduleAvg, skillsFraction, overall, skillsDone, skillsTotal: skills.length };
}
