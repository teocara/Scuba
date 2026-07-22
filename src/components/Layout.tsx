import { NavLink, Outlet } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/modules", label: "Moduli di Studio", end: false },
  { to: "/skills", label: "Checklist Abilità", end: false },
];

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-10 bg-gradient-to-r from-sky-700 via-cyan-700 to-teal-700 text-white shadow-md">
        <div className="mx-auto max-w-5xl px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <NavLink to="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="text-2xl">🤿</span>
            Open Water Trainer
          </NavLink>
          <nav className="flex gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    isActive ? "bg-white text-cyan-800" : "text-cyan-50 hover:bg-white/15"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8">
        <Outlet />
      </main>
      <footer className="text-center text-xs text-slate-400 py-6">
        Solo per pratica e studio — immergiti sempre nei limiti della tua certificazione e formazione.
      </footer>
    </div>
  );
}
