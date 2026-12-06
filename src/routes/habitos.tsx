import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { addDays } from "date-fns";
import { Trash2 } from "lucide-react";
import { CandleChart } from "@/components/charts";
import { HABIT_ICONS, HabitGlyph } from "@/components/glyphs";
import { Btn, Field, PageHead } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dayKey } from "@/lib/dates";
import { candlesFromDaily, habitDaily } from "@/lib/metrics";
import { useNota } from "@/lib/store";
import type { Habit, HabitIcon } from "@/lib/types";

export const Route = createFileRoute("/habitos")({
  component: Habitos,
  head: () => ({ meta: [{ title: "Hábitos · NŌTA" }] }),
});

function Habitos() {
  const habits = useNota((s) => s.habits);
  const toggleHabit = useNota((s) => s.toggleHabit);
  const addHabit = useNota((s) => s.addHabit);
  const removeHabit = useNota((s) => s.removeHabit);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<HabitIcon>("droplets");
  const today = new Date();
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27));
  const candles = candlesFromDaily(habitDaily(habits));

  return (
    <div>
      <PageHead kicker="Constancia" title="Hábitos" />
      <div className="expressive mb-4 overflow-x-auto border border-line bg-surface p-4">
        <div className="min-w-[720px]">
          <div className="mb-2 grid items-end gap-2 text-xs text-muted" style={{ gridTemplateColumns: "180px 1fr 72px" }}>
            <span>Hábito</span>
            <span className="grid text-center" style={{ gridTemplateColumns: "repeat(28, minmax(0, 1fr))" }}>
              {days.map((d) => (
                <span key={dayKey(d)}>{d.getDate()}</span>
              ))}
            </span>
            <span className="text-right">Racha</span>
          </div>
          <ul className="flex flex-col gap-2">
            {habits.map((h) => (
              <li key={h.id} className="grid items-center gap-2" style={{ gridTemplateColumns: "180px 1fr 72px" }}>
                <div className="flex min-w-0 items-center gap-2">
                  <HabitGlyph icon={h.icon} />
                  <span className="truncate text-sm">{h.name}</span>
                  <button type="button" aria-label={`Quitar ${h.name}`} onClick={() => removeHabit(h.id)} className="text-muted">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(28, minmax(0, 1fr))" }}>
                  {days.map((d) => {
                    const key = dayKey(d);
                    const on = Boolean(h.logs[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-label={`${h.name} ${key}`}
                        onClick={() => toggleHabit(h.id, key)}
                        className={cn("h-7 rounded-full", on ? "bg-primary" : "bg-surface-2")}
                      />
                    );
                  })}
                </div>
                <span className="text-right font-display text-xl font-bold tabular-nums">{streak(h, today)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <form
        className="mb-6 flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          addHabit({ name: name.trim(), icon });
          setName("");
        }}
      >
        <Field value={name} onChange={(e) => setName(e.target.value)} placeholder="Nuevo hábito" className="max-w-xs" />
        <div className="flex gap-1">
          {HABIT_ICONS.map((key) => (
            <button
              key={key}
              type="button"
              aria-label={key}
              onClick={() => setIcon(key)}
              className={cn(
                "flex size-11 items-center justify-center rounded-full border",
                icon === key ? "border-fg bg-fg text-bg" : "border-line text-fg",
              )}
            >
              <HabitGlyph icon={key} />
            </button>
          ))}
        </div>
        <Btn type="submit">Añadir</Btn>
      </form>
      <section className="expressive border border-line bg-surface p-5">
        <h2 className="mb-1 text-2xl font-bold">Velas semanales</h2>
        <p className="mb-3 text-sm text-muted">Cada vela es una semana: apertura el lunes, cierre el domingo, máximo y mínimo de hábitos cumplidos.</p>
        <CandleChart data={candles} />
      </section>
    </div>
  );
}

function streak(h: Habit, today: Date) {
  let d = new Date(today);
  if (!h.logs[dayKey(d)]) d = addDays(d, -1);
  let n = 0;
  while (h.logs[dayKey(d)]) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}
