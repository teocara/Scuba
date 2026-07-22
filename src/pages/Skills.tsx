import { skills } from "../data/skills";
import { useProgress } from "../lib/progress";
import type { Skill } from "../types";

const categories: Skill["category"][] = ["Acque Confinate", "Acque Libere", "Forma Fisica"];

export function Skills() {
  const { state, toggleSkill } = useProgress();
  const doneCount = skills.filter((s) => state.skills[s.id]?.completed).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Checklist delle Abilità</h1>
        <p className="text-slate-500 mt-1">
          Spunta ogni abilità e immersione man mano che la completi con il tuo istruttore. {doneCount}/{skills.length} completate.
        </p>
      </div>

      {categories.map((cat) => (
        <section key={cat}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400 mb-3">{cat}</h2>
          <div className="space-y-2">
            {skills
              .filter((s) => s.category === cat)
              .map((s) => {
                const done = state.skills[s.id]?.completed ?? false;
                const completedAt = state.skills[s.id]?.completedAt;
                return (
                  <button
                    key={s.id}
                    onClick={() => toggleSkill(s.id)}
                    className={`w-full text-left flex items-start gap-3 rounded-2xl border p-4 transition ${
                      done ? "bg-teal-50 border-teal-200" : "bg-white border-slate-100 hover:border-cyan-200"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                        done ? "bg-teal-600 border-teal-600 text-white" : "border-slate-300 text-transparent"
                      }`}
                    >
                      ✓
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${done ? "text-teal-800 line-through" : "text-slate-800"}`}>{s.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>
                      {done && completedAt && (
                        <p className="text-xs text-teal-600 mt-1">
                          Completata il {new Date(completedAt).toLocaleDateString("it-IT")}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
