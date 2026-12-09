import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Box,
  CalendarDays,
  CalendarRange,
  Headphones,
  Home,
  ListTodo,
  Menu,
  PenLine,
  Timer,
  X,
  CircleDot,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useNota } from "@/lib/store";

const LINKS = [
  { to: "/", label: "Inicio", icon: Home },
  { to: "/calendario", label: "Agenda", icon: CalendarDays },
  { to: "/horario", label: "Horario", icon: CalendarRange },
  { to: "/tareas", label: "Tareas", icon: ListTodo },
  { to: "/habitos", label: "Hábitos", icon: CircleDot },
  { to: "/cubo", label: "Cubo", icon: Box },
  { to: "/dibujo", label: "Dibujo", icon: PenLine },
  { to: "/foco", label: "Foco", icon: Timer },
  { to: "/musica", label: "Música", icon: Headphones },
  { to: "/datos", label: "Datos", icon: BarChart3 },
] as const;

function usePath() {
  return useRouterState({ select: (s) => s.location.pathname });
}

export function StoreGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const unsub = useNota.persist.onFinishHydration(() => setReady(true));
    void useNota.persist.rehydrate();
    return unsub;
  }, []);
  if (!ready) return <div className="min-h-dvh bg-bg" />;
  return children;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePath();
  const [more, setMore] = useState(false);
  const dock = LINKS.filter((l) => ["/", "/calendario", "/tareas", "/cubo"].includes(l.to));

  if (path === "/") {
    return <div className="min-h-dvh bg-bg">{children}</div>;
  }

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[92px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col items-center gap-1 overflow-y-auto border-r border-line bg-bg/90 px-2 py-4 md:flex">
        <Link to="/" className="mb-3 flex flex-col items-center gap-1" aria-label="NŌTA inicio">
          <Glyph />
          <span className="font-display text-xs font-bold tracking-widest">NŌTA</span>
        </Link>
        {LINKS.map((l) => {
          const on = path === l.to;
          const Icon = l.icon;
          return (
            <Link
              key={l.to}
              to={l.to}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex w-full flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-xs",
                on ? "bg-fg text-bg" : "text-muted hover:text-fg",
              )}
            >
              <Icon className="size-5" />
              {l.label}
            </Link>
          );
        })}
      </aside>
      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-3 backdrop-blur md:hidden">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-extrabold">
            <Glyph />
            NŌTA
          </Link>
          <span className="text-xs tracking-widest text-muted uppercase">sistema</span>
        </div>
        <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">{children}</div>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur md:hidden">
        {more && (
          <div className="grid grid-cols-3 gap-2 border-b border-line p-3">
            {LINKS.filter((l) => !dock.some((d) => d.to === l.to)).map((l) => {
              const Icon = l.icon;
              const on = path === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setMore(false)}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-xs",
                    on ? "bg-fg text-bg" : "bg-surface text-fg",
                  )}
                >
                  <Icon className="size-5" />
                  {l.label}
                </Link>
              );
            })}
          </div>
        )}
        <div className="grid grid-cols-5">
          {dock.map((l) => {
            const on = path === l.to;
            const Icon = l.icon;
            return (
              <Link
                key={l.to}
                to={l.to}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-0.5 text-xs",
                  on ? "text-fg" : "text-muted",
                )}
              >
                <Icon className="size-5" />
                {l.label}
              </Link>
            );
          })}
          <button
            type="button"
            className={cn("flex h-16 flex-col items-center justify-center gap-0.5 text-xs", more ? "text-fg" : "text-muted")}
            onClick={() => setMore((v) => !v)}
          >
            {more ? <X className="size-5" /> : <Menu className="size-5" />}
            Más
          </button>
        </div>
      </nav>
    </div>
  );
}

function Glyph() {
  return (
    <span className="grid grid-cols-2 gap-0.5" aria-hidden="true">
      <i className="size-1.5 rounded-full bg-primary" />
      <i className="size-1.5 rounded-full bg-fg" />
      <i className="size-1.5 rounded-full bg-fg" />
      <i className="size-1.5 rounded-full bg-fg" />
    </span>
  );
}
