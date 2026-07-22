import { Link } from "react-router-dom";
import { modules } from "../data/course";
import { useProgress, moduleCompletion } from "../lib/progress";
import { ProgressBar } from "../components/ProgressBar";

export function ModulesList() {
  const { state } = useProgress();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Moduli di Studio</h1>
        <p className="text-slate-500 mt-1">Leggi ogni lezione, poi supera il quiz (80%+) per completare il modulo.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {modules.map((m) => {
          const { lessonFraction, quizPassed, bestQuizScore } = moduleCompletion(state, m.id);
          const done = lessonFraction >= 1 && quizPassed;
          return (
            <Link
              key={m.id}
              to={`/modules/${m.id}`}
              className="rounded-2xl bg-white shadow-sm border border-slate-100 p-6 hover:shadow-md hover:border-cyan-200 transition"
            >
              <div className="flex items-start gap-3">
                <span className="text-3xl">{m.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-slate-800">{m.title}</h2>
                    {done && <span className="text-xs font-medium text-teal-700 bg-teal-50 rounded-full px-2 py-0.5">Completato</span>}
                  </div>
                  <p className="text-sm text-slate-500 mt-1">{m.summary}</p>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>{m.lessons.length} lezioni</span>
                  <span>{bestQuizScore !== null ? `Punteggio migliore ${Math.round(bestQuizScore * 100)}%` : "Nessun tentativo ancora"}</span>
                </div>
                <ProgressBar fraction={lessonFraction} colorClass={quizPassed ? "bg-teal-500" : "bg-cyan-500"} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
