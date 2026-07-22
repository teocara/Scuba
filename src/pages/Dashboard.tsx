import { Link } from "react-router-dom";
import { modules } from "../data/course";
import { useProgress, moduleCompletion, overallProgress } from "../lib/progress";
import { ProgressBar } from "../components/ProgressBar";

export function Dashboard() {
  const { state } = useProgress();
  const { moduleAvg, skillsFraction, overall, skillsDone, skillsTotal } = overallProgress(state);

  const modulesComplete = modules.filter((m) => {
    const { lessonFraction, quizPassed } = moduleCompletion(state, m.id);
    return lessonFraction >= 1 && quizPassed;
  }).length;

  const readyForCert = overall >= 0.99;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-white shadow-sm border border-slate-100 p-6 sm:p-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">Pronti per la Certificazione</h1>
        <p className="text-slate-500 mt-1">I tuoi progressi verso la certificazione Open Water.</p>

        <div className="mt-6">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-sm font-medium text-slate-600">Progresso complessivo</span>
            <span className="text-sm font-semibold text-cyan-700">{Math.round(overall * 100)}%</span>
          </div>
          <ProgressBar fraction={overall} colorClass="bg-gradient-to-r from-cyan-500 to-teal-500" />
        </div>

        {readyForCert ? (
          <div className="mt-5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 px-4 py-3 text-sm font-medium">
            🎉 Hai completato tutti i moduli e le abilità. Parla con il tuo istruttore per la certificazione!
          </div>
        ) : (
          <div className="mt-5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 px-4 py-3 text-sm">
            Continua così — completa i moduli di studio rimanenti e registra le tue abilità per essere pronto alla certificazione.
          </div>
        )}
      </section>

      <section className="grid sm:grid-cols-2 gap-4">
        <Link
          to="/modules"
          className="rounded-2xl bg-white shadow-sm border border-slate-100 p-6 hover:shadow-md hover:border-cyan-200 transition"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Moduli di Studio</h2>
            <span className="text-sm text-slate-400">
              {modulesComplete}/{modules.length}
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar fraction={moduleAvg} />
          </div>
          <p className="text-sm text-slate-500 mt-3">
            Lezioni teoriche e quiz su fisica, attrezzatura, pianificazione, abilità, ambiente ed emergenze.
          </p>
        </Link>

        <Link
          to="/skills"
          className="rounded-2xl bg-white shadow-sm border border-slate-100 p-6 hover:shadow-md hover:border-cyan-200 transition"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Checklist delle Abilità</h2>
            <span className="text-sm text-slate-400">
              {skillsDone}/{skillsTotal}
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar fraction={skillsFraction} colorClass="bg-teal-500" />
          </div>
          <p className="text-sm text-slate-500 mt-3">
            Abilità in acque confinate e acque libere, oltre ai requisiti fisici per la certificazione.
          </p>
        </Link>
      </section>

      <section className="rounded-2xl bg-white shadow-sm border border-slate-100 p-6 sm:p-8">
        <h2 className="font-semibold text-slate-800 mb-4">Progresso dei Moduli</h2>
        <div className="space-y-4">
          {modules.map((m) => {
            const { lessonFraction, quizPassed, bestQuizScore } = moduleCompletion(state, m.id);
            return (
              <Link
                key={m.id}
                to={`/modules/${m.id}`}
                className="flex items-center gap-4 group"
              >
                <span className="text-2xl">{m.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700 group-hover:text-cyan-700 truncate">
                      {m.title}
                    </span>
                    <span className="text-xs text-slate-400 shrink-0 ml-2">
                      {quizPassed ? `Quiz ${Math.round((bestQuizScore ?? 0) * 100)}%` : "Quiz da fare"}
                    </span>
                  </div>
                  <div className="mt-1">
                    <ProgressBar fraction={lessonFraction} colorClass={quizPassed ? "bg-teal-500" : "bg-cyan-500"} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
