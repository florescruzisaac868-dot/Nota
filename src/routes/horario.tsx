import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Btn, Field, Labeled, Modal, PageHead } from "@/components/ui";
import { packIntervals } from "@/lib/calendar";
import { cn } from "@/lib/cn";
import { fromMin, toMin } from "@/lib/dates";
import { useNota } from "@/lib/store";
import type { ScheduleBlock } from "@/lib/types";

export const Route = createFileRoute("/horario")({
  component: Horario,
  head: () => ({ meta: [{ title: "Horario · NŌTA" }] }),
});

const DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const HOUR_START = 7;
const HOUR_END = 23;
const PX = 48;

function Horario() {
  const blocks = useNota((s) => s.blocks);
  const addBlock = useNota((s) => s.addBlock);
  const removeBlock = useNota((s) => s.removeBlock);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [active, setActive] = useState<ScheduleBlock | null>(null);

  const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);

  const save = () => {
    if (!title.trim() || days.length === 0) return;
    let a = toMin(start);
    let b = toMin(end);
    if (b <= a) b = a + 60;
    for (const day of days) addBlock({ title: title.trim(), day, startMin: a, endMin: b });
    setTitle("");
    setOpen(false);
  };

  return (
    <div>
      <PageHead kicker="Semana tipo" title="Horario">
        <Btn onClick={() => setOpen(true)}>Nuevo bloque</Btn>
      </PageHead>
      <p className="mb-4 text-sm text-muted">
        Los bloques crecen con la duración. Márcalos en días seguidos y quedan alineados como una serie.
      </p>
      <div className="expressive overflow-x-auto border border-line bg-surface">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-[48px_repeat(7,1fr)] border-b border-line">
            <div />
            {DAYS.map((d) => (
              <div key={d} className="px-2 py-3 text-xs tracking-widest text-muted uppercase">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[48px_repeat(7,1fr)]">
            <div>
              {hours.map((h) => (
                <div key={h} className="h-12 pr-1 text-right text-xs text-muted tabular-nums">
                  {String(h).padStart(2, "0")}
                </div>
              ))}
            </div>
            {DAYS.map((_, day) => {
              const mine = blocks
                .filter((b) => b.day === day)
                .map((b) => ({ ...b, start: b.startMin, end: b.endMin }));
              const placed = packIntervals(mine);
              return (
                <div key={day} className="relative border-l border-line" style={{ height: hours.length * PX }}>
                  {placed.map((b) => {
                    const top = ((b.start - HOUR_START * 60) / 60) * PX;
                    const height = Math.max(26, ((b.end - b.start) / 60) * PX - 3);
                    const width = 100 / b.lanes;
                    const prev = blocks.some(
                      (o) => o.title === b.title && o.day === day - 1 && o.startMin === b.startMin && o.endMin === b.endMin,
                    );
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setActive(b)}
                        className={cn(
                          "absolute overflow-hidden px-1.5 py-1 text-left text-xs",
                          prev ? "rounded-r-2xl bg-primary text-primary-fg" : "rounded-2xl bg-fg text-bg",
                        )}
                        style={{
                          top,
                          height,
                          left: `calc(${b.lane * width}% + 2px)`,
                          width: `calc(${width}% - 4px)`,
                        }}
                      >
                        <span className="block truncate font-medium">{b.title}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Bloque">
        <div className="flex flex-col gap-3">
          <Labeled label="Nombre">
            <Field value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Trabajo, clase, entreno…" />
          </Labeled>
          <div className="grid grid-cols-2 gap-3">
            <Labeled label="Desde">
              <Field type="time" value={start} onChange={(e) => setStart(e.target.value)} />
            </Labeled>
            <Labeled label="Hasta">
              <Field type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
            </Labeled>
          </div>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d, i) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays((curr) => (curr.includes(i) ? curr.filter((x) => x !== i) : [...curr, i]))}
                className={cn(
                  "h-10 rounded-full px-3 text-sm",
                  days.includes(i) ? "bg-fg text-bg" : "border border-line text-muted",
                )}
              >
                {d}
              </button>
            ))}
          </div>
          <Btn onClick={save}>Guardar</Btn>
        </div>
      </Modal>
      <Modal open={active != null} onClose={() => setActive(null)} title={active?.title ?? ""}>
        {active && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted">
              {DAYS[active.day]} · {fromMin(active.startMin)} – {fromMin(active.endMin)}
            </p>
            <Btn
              tone="danger"
              onClick={() => {
                removeBlock(active.id);
                setActive(null);
              }}
            >
              Quitar bloque
            </Btn>
          </div>
        )}
      </Modal>
    </div>
  );
}
