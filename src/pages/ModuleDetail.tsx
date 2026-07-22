import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { modules } from "../data/course";
import { useProgress, moduleCompletion } from "../lib/progress";
import { ProgressBar } from "../components/ProgressBar";

type Tab = "lessons" | "quiz";

export function ModuleDetail() {
  const { moduleId } = useParams();
  const mod = modules.find((m) => m.id === moduleId);
  const { state, markLessonRead, recordQuizScore } = useProgress();
  const [tab, setTab] = useState<Tab>("lessons");

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  if (!mod) return <Navigate to="/modules" replace />;

  const progress = state.modules[mod.id];
  const { lessonFraction, quizPassed } = moduleCompletion(state, mod.id);

  const score = useMemo(() => {
    if (!submitted) return null;
    const correct = mod.quiz.filter((q) => answers[q.id] === q.correctIndex).length;
    return correct / mod.quiz.length;
  }, [submitted, answers, mod]);

  function handleSubmitQuiz() {
    setSubmitted(true);
    const correct = mod!.quiz.filter((q) => answers[q.id] === q.correctIndex).length;
    recordQuizScore(mod!.id, correct / mod!.quiz.length);
  }

  function retakeQuiz() {
    setAnswers({});
    setSubmitted(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/modules" className="text-sm text-cyan-700 hover:underline">
          ← Tutti i moduli
        </Link>
        <h1 className="text-2xl font-bold text-slate-800 mt-2 flex items-center gap-3">
          <span>{mod.emoji}</span> {mod.title}
        </h1>
        <p className="text-slate-500 mt-1">{mod.summary}</p>
        <div className="mt-4 max-w-sm">
          <ProgressBar fraction={lessonFraction} colorClass={quizPassed ? "bg-teal-500" : "bg-cyan-500"} />
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("lessons")}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
            tab === "lessons" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500"
          }`}
        >
          Lezioni ({progress?.lessonsRead.length ?? 0}/{mod.lessons.length})
        </button>
        <button
          onClick={() => setTab("quiz")}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
            tab === "quiz" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500"
          }`}
        >
          Quiz {quizPassed && "✓"}
        </button>
      </div>

      {tab === "lessons" && (
        <div className="space-y-4">
          {mod.lessons.map((lesson) => {
            const read = progress?.lessonsRead.includes(lesson.id) ?? false;
            return (
              <div key={lesson.id} className="rounded-2xl bg-white shadow-sm border border-slate-100 p-6">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-semibold text-slate-800">{lesson.title}</h3>
                  {read && <span className="text-xs font-medium text-teal-700 bg-teal-50 rounded-full px-2 py-0.5 shrink-0">Letta</span>}
                </div>
                <div className="mt-3 space-y-3 text-sm text-slate-600 leading-relaxed">
                  {lesson.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                {!read && (
                  <button
                    onClick={() => markLessonRead(mod.id, lesson.id)}
                    className="mt-4 rounded-full bg-cyan-700 text-white text-sm font-medium px-4 py-1.5 hover:bg-cyan-800 transition"
                  >
                    Segna come letta
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={() => setTab("quiz")}
            className="w-full rounded-2xl bg-gradient-to-r from-sky-600 to-teal-600 text-white font-semibold py-3 hover:opacity-90 transition"
          >
            Vai al Quiz →
          </button>
        </div>
      )}

      {tab === "quiz" && (
        <div className="space-y-4">
          {mod.quiz.map((q, idx) => {
            const chosen = answers[q.id];
            return (
              <div key={q.id} className="rounded-2xl bg-white shadow-sm border border-slate-100 p-6">
                <p className="font-medium text-slate-800 mb-3">
                  {idx + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, i) => {
                    let optionClass = "border-slate-200 hover:border-cyan-300";
                    if (submitted) {
                      if (i === q.correctIndex) optionClass = "border-teal-400 bg-teal-50";
                      else if (i === chosen) optionClass = "border-red-300 bg-red-50";
                      else optionClass = "border-slate-200 opacity-60";
                    } else if (chosen === i) {
                      optionClass = "border-cyan-500 bg-cyan-50";
                    }
                    return (
                      <button
                        key={i}
                        disabled={submitted}
                        onClick={() => setAnswers((a) => ({ ...a, [q.id]: i }))}
                        className={`w-full text-left rounded-xl border px-4 py-2.5 text-sm text-slate-700 transition ${optionClass}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {!submitted ? (
            <button
              onClick={handleSubmitQuiz}
              disabled={Object.keys(answers).length < mod.quiz.length}
              className="w-full rounded-2xl bg-cyan-700 text-white font-semibold py-3 hover:bg-cyan-800 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Invia Quiz
            </button>
          ) : (
            <div
              className={`rounded-2xl p-6 text-center border ${
                (score ?? 0) >= 0.8 ? "bg-teal-50 border-teal-200" : "bg-amber-50 border-amber-200"
              }`}
            >
              <p className="text-lg font-bold text-slate-800">
                Hai ottenuto {Math.round((score ?? 0) * 100)}%
              </p>
              <p className="text-sm text-slate-600 mt-1">
                {(score ?? 0) >= 0.8 ? "Ottimo lavoro — modulo superato! 🎉" : "Devi ottenere almeno l'80% per superare il quiz di questo modulo."}
              </p>
              <button
                onClick={retakeQuiz}
                className="mt-4 rounded-full bg-white border border-slate-300 text-slate-700 text-sm font-medium px-4 py-1.5 hover:bg-slate-50 transition"
              >
                Ripeti il Quiz
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
