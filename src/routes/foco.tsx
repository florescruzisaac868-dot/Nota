import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CandleChart } from "@/components/charts";
import { Btn, Field, Labeled, PageHead } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dayKey } from "@/lib/dates";
import { candlesFromDaily, pomoDaily } from "@/lib/metrics";
import { useNota } from "@/lib/store";

export const Route = createFileRoute("/foco")({
  component: Foco,
  head: () => ({ meta: [{ title: "Foco · NŌTA" }] }),
});

type Mode = "focus" | "short" | "long";

function Foco() {
  const settings = useNota((s) => s.pomoSettings);
  const setPomoSettings = useNota((s) => s.setPomoSettings);
  const addPomo = useNota((s) => s.addPomo);
  const pomos = useNota((s) => s.pomos);
  const tasks = useNota((s) => s.tasks);
  const [mode, setMode] = useState<Mode>("focus");
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(settings.focus * 60);
  const [round, setRound] = useState(0);
  const [label, setLabel] = useState("");
  const totalRef = useRef(settings.focus * 60);
  const modeRef = useRef<Mode>("focus");

  const lengthOf = (m: Mode) => (m === "focus" ? settings.focus : m === "short" ? settings.short : settings.long) * 60;

  const switchMode = (m: Mode) => {
    modeRef.current = m;
    setMode(m);
    const len = lengthOf(m);
    totalRef.current = len;
    setLeft(len);
    setRunning(false);
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((v) => {
        if (v > 1) return v - 1;
        queueMicrotask(() => finish());
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // finish is stable enough for this interval; settings are read from refs at completion
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const finish = () => {
    setRunning(false);
    chime();
    const current = modeRef.current;
    if (current === "focus") {
      addPomo({ minutes: settings.focus, at: new Date().toISOString(), label: label || "Foco" });
      const nextRound = round + 1;
      setRound(nextRound);
      switchMode(nextRound % settings.rounds === 0 ? "long" : "short");
    } else {
      switchMode("focus");
    }
  };

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const total = Math.max(1, totalRef.current);
  const progress = 1 - left / total;
  const r = 96;
  const c = 2 * Math.PI * r;
  const todayKey = dayKey(new Date());
  const today = pomos.filter((p) => dayKey(new Date(p.at)) === todayKey);
  const candles = candlesFromDaily(pomoDaily(pomos));
  const openTasks = tasks.filter((t) => !t.done).slice(0, 6);

  return (
    <div>
      <PageHead kicker="Pomodoro" title="Foco" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="expressive flex flex-col items-center border border-line bg-surface px-4 py-8">
          <div className="mb-6 flex gap-2">
            {(
              [
                ["focus", "Foco"],
                ["short", "Corto"],
                ["long", "Largo"],
              ] as const
            ).map(([id, name]) => (
              <button
                key={id}
                type="button"
                onClick={() => switchMode(id)}
                className={cn(
                  "h-10 rounded-full px-4 text-sm",
                  mode === id ? "bg-fg text-bg" : "border border-line text-muted",
                )}
              >
                {name}
              </button>
            ))}
          </div>
          <svg viewBox="0 0 240 240" className="h-64 w-64">
            <circle cx="120" cy="120" r={r} fill="none" stroke="var(--color-line)" strokeWidth="10" />
            <circle
              cx="120"
              cy="120"
              r={r}
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${c * progress} ${c}`}
              transform="rotate(-90 120 120)"
            />
            <text
              x="120"
              y="128"
              textAnchor="middle"
              fill="var(--color-fg)"
              fontFamily="Syne, Outfit, sans-serif"
              fontSize="52"
              fontWeight="800"
            >
              {mm}:{ss}
            </text>
          </svg>
          <p className="mt-2 text-sm text-muted">
            Ronda {round} · siguiente descanso largo cada {settings.rounds}
          </p>
          <div className="mt-5 flex gap-2">
            <Btn onClick={() => setRunning((v) => !v)}>{running ? "Pausa" : "Empezar"}</Btn>
            <Btn tone="ghost" onClick={() => switchMode(mode)}>
              Reiniciar
            </Btn>
          </div>
          <div className="mt-6 w-full max-w-md">
            <p className="mb-2 text-xs tracking-widest text-muted uppercase">Sobre qué</p>
            <div className="flex flex-wrap gap-2">
              {openTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLabel(t.title)}
                  className={cn(
                    "rounded-full px-3 py-2 text-xs",
                    label === t.title ? "bg-primary text-primary-fg" : "border border-line text-fg",
                  )}
                >
                  {t.title}
                </button>
              ))}
            </div>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <section className="expressive-inv bg-fg p-5 text-bg">
            <p className="text-xs tracking-widest uppercase text-bg/60">Hoy</p>
            <p className="font-display text-5xl font-extrabold tabular-nums">{today.reduce((a, p) => a + p.minutes, 0)}</p>
            <p className="text-sm text-bg/70">{today.length} pomodoros completos</p>
          </section>
          <section className="expressive border border-line bg-surface p-4">
            <h2 className="mb-3 text-xl font-bold">Duraciones</h2>
            <div className="grid grid-cols-2 gap-3">
              <Labeled label="Foco">
                <Field
                  type="number"
                  min={1}
                  max={90}
                  value={settings.focus}
                  onChange={(e) => setPomoSettings({ focus: clamp(e.target.value, 25) })}
                />
              </Labeled>
              <Labeled label="Corto">
                <Field
                  type="number"
                  min={1}
                  max={30}
                  value={settings.short}
                  onChange={(e) => setPomoSettings({ short: clamp(e.target.value, 5) })}
                />
              </Labeled>
              <Labeled label="Largo">
                <Field
                  type="number"
                  min={1}
                  max={45}
                  value={settings.long}
                  onChange={(e) => setPomoSettings({ long: clamp(e.target.value, 15) })}
                />
              </Labeled>
              <Labeled label="Rondas">
                <Field
                  type="number"
                  min={2}
                  max={8}
                  value={settings.rounds}
                  onChange={(e) => setPomoSettings({ rounds: clamp(e.target.value, 4) })}
                />
              </Labeled>
            </div>
          </section>
        </div>
      </div>
      <section className="expressive mt-4 border border-line bg-surface p-5">
        <h2 className="mb-1 text-2xl font-bold">Velas de foco</h2>
        <p className="mb-3 text-sm text-muted">Minutos de foco por semana. Apertura, cierre, pico y valle.</p>
        <CandleChart data={candles} unit=" min" />
      </section>
    </div>
  );
}

function clamp(value: string, fallback: number) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.round(n);
}

function chime() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 392;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.5);
  } catch {
    /* ignore */
  }
}
