import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { formatStat, sessionStats } from "@/lib/cube";
import { nextUp } from "@/lib/calendar";
import { dayKey, labelDay, mondayIndex } from "@/lib/dates";
import { promptForDate } from "@/lib/prompts";
import { useNota } from "@/lib/store";
import { cn } from "@/lib/cn";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const data = useNota();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hour = now.getHours();
  const greet = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const todayKey = dayKey(now);
  const upcoming = nextUp(data.events, now);
  const openTasks = data.tasks.filter((t) => !t.done);
  const dueToday = openTasks.filter((t) => t.due && t.due <= todayKey);
  const session = data.sessions.find((s) => s.id === data.activeSessionId);
  const solves = data.solves.filter((s) => s.sessionId === data.activeSessionId);
  const stats = sessionStats(solves);
  const habitsDone = data.habits.filter((h) => h.logs[todayKey]).length;
  const todayPomos = data.pomos.filter((p) => dayKey(new Date(p.at)) === todayKey);
  const focusMin = todayPomos.reduce((a, p) => a + p.minutes, 0);
  const detox = data.detox.find((d) => d.date === todayKey);
  const prompt = promptForDate(now);
  const blocks = data.blocks
    .filter((b) => b.day === mondayIndex(now))
    .sort((a, b) => a.startMin - b.startMin);

  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");

  return (
    <div className="grid gap-3 md:grid-cols-12">
      <section className="expressive flex min-h-72 flex-col justify-between bg-fg p-6 text-bg md:col-span-7">
        <div className="flex items-center justify-between text-xs tracking-widest uppercase">
          <span>{greet}</span>
          <span>{labelDay(now)}</span>
        </div>
        <p className="font-display text-7xl font-extrabold tabular-nums tracking-tight sm:text-8xl">
          {hh}
          <span className="text-bg/40">:</span>
          {mm}
        </p>
        <p className="max-w-sm text-sm text-bg/70">
          Un sistema quieto. Agenda, cubo, dibujo y foco en la misma superficie.
        </p>
      </section>

      <Link
        to="/calendario"
        className="expressive-inv flex min-h-72 flex-col justify-between border border-line bg-surface p-6 md:col-span-5"
      >
        <p className="text-xs tracking-widest text-muted uppercase">Siguiente</p>
        {upcoming ? (
          <>
            <div>
              <p className="font-display text-3xl font-bold">{upcoming.event.title}</p>
              <p className="mt-2 text-sm text-muted">
                {labelDay(upcoming.when, "EEEE d")}
                {upcoming.event.allDay ? " · todo el día" : ` · ${upcoming.event.startTime}`}
              </p>
            </div>
            <p className="text-sm text-muted">
              {upcoming.event.repeat === "none" ? "Bloque continuo" : "Se repite y la barra se alarga"}
            </p>
          </>
        ) : (
          <p className="text-lg">Nada en el horizonte.</p>
        )}
      </Link>

      <section className="expressive border border-line bg-surface p-5 md:col-span-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Tareas</h2>
          <Link to="/tareas" className="text-sm text-muted">
            {openTasks.length} abiertas
          </Link>
        </div>
        <ul className="flex flex-col gap-2">
          {dueToday.slice(0, 4).map((t) => (
            <li key={t.id} className="flex items-center gap-2 text-sm">
              <i className={cn("size-2 rounded-full", t.priority === "alta" ? "bg-primary" : "bg-fg")} />
              <span className="truncate">{t.title}</span>
            </li>
          ))}
          {dueToday.length === 0 && <li className="text-sm text-muted">Nada vence hoy.</li>}
        </ul>
      </section>

      <section className="expressive border border-line bg-surface p-5 md:col-span-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Hábitos</h2>
          <Link to="/habitos" className="text-sm text-muted">
            {habitsDone}/{data.habits.length}
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.habits.map((h) => (
            <span
              key={h.id}
              className={cn(
                "rounded-full px-3 py-1 text-xs",
                h.logs[todayKey] ? "bg-fg text-bg" : "border border-line text-muted",
              )}
            >
              {h.name}
            </span>
          ))}
        </div>
      </section>

      <Link to="/cubo" className="expressive flex flex-col justify-between bg-primary p-5 text-primary-fg md:col-span-4">
        <p className="text-xs tracking-widest uppercase">Cubo · {session?.name ?? "sesión"}</p>
        <p className="font-display text-5xl font-extrabold tabular-nums">{formatStat(stats.ao5)}</p>
        <p className="text-sm">ao5 actual · mejor {formatStat(stats.best)}</p>
      </Link>

      <Link to="/horario" className="expressive border border-line bg-surface p-5 md:col-span-5">
        <h2 className="mb-3 text-xl font-bold">Hoy en el horario</h2>
        <ul className="flex flex-col gap-2">
          {blocks.slice(0, 4).map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate">{b.title}</span>
              <span className="tabular-nums text-muted">
                {mins(b.startMin)}–{mins(b.endMin)}
              </span>
            </li>
          ))}
        </ul>
      </Link>

      <Link to="/foco" className="expressive-inv border border-line bg-surface p-5 md:col-span-3">
        <p className="text-xs tracking-widest text-muted uppercase">Foco</p>
        <p className="mt-3 font-display text-4xl font-extrabold tabular-nums">{focusMin}</p>
        <p className="text-sm text-muted">minutos hoy · {todayPomos.length} pomodoros</p>
      </Link>

      <Link to="/musica" className="expressive border border-line bg-surface p-5 md:col-span-4">
        <p className="text-xs tracking-widest text-muted uppercase">Pantalla</p>
        <p className="mt-3 font-display text-4xl font-extrabold tabular-nums">
          {detox?.logged ? detox.screenMin : "—"}
          <span className="text-lg text-muted">/{data.detoxGoal}</span>
        </p>
        <p className="text-sm text-muted">minutos registrados hoy</p>
      </Link>

      <Link to="/dibujo" className="expressive border border-line bg-fg p-5 text-bg md:col-span-12">
        <p className="text-xs tracking-widest uppercase text-bg/60">Dibujo de hoy</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-bold">{prompt.title}</h2>
          <p className="max-w-md text-sm text-bg/70">{prompt.detail}</p>
        </div>
      </Link>
    </div>
  );
}

function mins(m: number) {
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
