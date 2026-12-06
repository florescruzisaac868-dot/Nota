import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { addMonths, addWeeks, isSameMonth, isToday } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Btn, Field, IconBtn, Labeled, Modal, PageHead, Seg, Select, Area } from "@/components/ui";
import { dayChips, eventsOn, packIntervals, weekSpans } from "@/lib/calendar";
import { cn } from "@/lib/cn";
import { dayKey, labelDay, labelMonth, monthCells, toMin, weekDays } from "@/lib/dates";
import { useNota } from "@/lib/store";
import type { CalEvent, Repeat } from "@/lib/types";

export const Route = createFileRoute("/calendario")({
  component: Calendario,
  head: () => ({ meta: [{ title: "Agenda · NŌTA" }] }),
});

const HOUR_START = 7;
const HOUR_END = 23;
const PX = 52;
const DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function blank(day: string): Omit<CalEvent, "id"> {
  return {
    title: "",
    startDate: day,
    endDate: day,
    allDay: true,
    startTime: "09:00",
    endTime: "10:00",
    repeat: "none",
    notes: "",
  };
}

function Calendario() {
  const events = useNota((s) => s.events);
  const addEvent = useNota((s) => s.addEvent);
  const updateEvent = useNota((s) => s.updateEvent);
  const removeEvent = useNota((s) => s.removeEvent);
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState(() => new Date());
  const [view, setView] = useState("mes");
  const [editing, setEditing] = useState<CalEvent | null>(null);
  const [draft, setDraft] = useState<Omit<CalEvent, "id"> | null>(null);

  const openNew = (day: Date) => {
    setDraft(blank(dayKey(day)));
    setEditing(null);
  };
  const openEdit = (ev: CalEvent) => {
    setEditing(ev);
    setDraft({ ...ev });
  };
  const close = () => setDraft(null);

  const save = () => {
    if (!draft || !draft.title.trim()) return;
    let next = { ...draft, title: draft.title.trim() };
    if (next.endDate && next.endDate < next.startDate) {
      next = { ...next, startDate: next.endDate, endDate: next.startDate };
    }
    if (!next.endDate) next.endDate = next.repeat === "none" ? next.startDate : "";
    if (editing) updateEvent(editing.id, next);
    else addEvent(next);
    close();
  };

  return (
    <div>
      <PageHead kicker="Calendario" title={labelMonth(cursor)}>
        <div className="flex flex-wrap items-center gap-2">
          <Seg
            value={view}
            onChange={setView}
            options={[
              { id: "mes", label: "Mes" },
              { id: "semana", label: "Semana" },
            ]}
          />
          <IconBtn label="Anterior" onClick={() => setCursor((d) => (view === "mes" ? addMonths(d, -1) : addWeeks(d, -1)))}>
            <ChevronLeft className="size-5" />
          </IconBtn>
          <Btn tone="ghost" onClick={() => { const n = new Date(); setCursor(n); setSelected(n); }}>
            Hoy
          </Btn>
          <IconBtn label="Siguiente" onClick={() => setCursor((d) => (view === "mes" ? addMonths(d, 1) : addWeeks(d, 1)))}>
            <ChevronRight className="size-5" />
          </IconBtn>
          <Btn onClick={() => openNew(selected)}>Nuevo</Btn>
        </div>
      </PageHead>
      <p className="mb-4 max-w-2xl text-sm text-muted">
        Si un evento dura varios días, o se repite en días seguidos, el rectángulo se alarga a través de la semana.
      </p>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="expressive overflow-hidden border border-line bg-surface">
          {view === "mes" ? (
            <MonthGrid cursor={cursor} selected={selected} onSelect={setSelected} onEdit={openEdit} events={events} />
          ) : (
            <WeekGrid cursor={cursor} onEdit={openEdit} events={events} onSelect={setSelected} />
          )}
        </div>
        <DayAgenda day={selected} events={eventsOn(events, selected)} onEdit={openEdit} onCreate={() => openNew(selected)} />
      </div>
      <Modal open={draft != null} onClose={close} title={editing ? "Editar evento" : "Nuevo evento"}>
        {draft && (
          <div className="flex flex-col gap-3">
            <Labeled label="Título">
              <Field value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Nombre" />
            </Labeled>
            <div className="grid grid-cols-2 gap-3">
              <Labeled label="Desde">
                <Field type="date" value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} />
              </Labeled>
              <Labeled label={draft.repeat === "none" ? "Hasta" : "Repetir hasta"}>
                <Field type="date" value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} />
              </Labeled>
            </div>
            <Labeled label="Repetición">
              <Select value={draft.repeat} onChange={(e) => setDraft({ ...draft, repeat: e.target.value as Repeat })}>
                <option value="none">No se repite</option>
                <option value="daily">Cada día</option>
                <option value="weekdays">Entre semana</option>
                <option value="weekly">Cada semana</option>
              </Select>
            </Labeled>
            <label className="flex items-center gap-2 text-sm text-fg">
              <input
                type="checkbox"
                checked={draft.allDay}
                onChange={(e) => setDraft({ ...draft, allDay: e.target.checked })}
              />
              Todo el día
            </label>
            {!draft.allDay && (
              <div className="grid grid-cols-2 gap-3">
                <Labeled label="Empieza">
                  <Field type="time" value={draft.startTime} onChange={(e) => setDraft({ ...draft, startTime: e.target.value })} />
                </Labeled>
                <Labeled label="Termina">
                  <Field type="time" value={draft.endTime} onChange={(e) => setDraft({ ...draft, endTime: e.target.value })} />
                </Labeled>
              </div>
            )}
            <Labeled label="Notas">
              <Area value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </Labeled>
            <div className="mt-2 flex flex-wrap gap-2">
              <Btn onClick={save}>Guardar</Btn>
              {editing && (
                <Btn
                  tone="danger"
                  onClick={() => {
                    removeEvent(editing.id);
                    close();
                  }}
                >
                  Eliminar
                </Btn>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function MonthGrid({
  cursor,
  selected,
  events,
  onSelect,
  onEdit,
}: {
  cursor: Date;
  selected: Date;
  events: CalEvent[];
  onSelect: (d: Date) => void;
  onEdit: (e: CalEvent) => void;
}) {
  const cells = useMemo(() => monthCells(cursor), [cursor]);
  const weeks = [0, 1, 2, 3, 4, 5].map((w) => cells.slice(w * 7, w * 7 + 7));
  return (
    <div>
      <div className="grid grid-cols-7 border-b border-line">
        {DAYS.map((d) => (
          <div key={d} className="px-2 py-2 text-xs tracking-widest text-muted uppercase">
            {d}
          </div>
        ))}
      </div>
      {weeks.map((week) => {
        const spans = weekSpans(events, week[0]);
        const lanes = spans.reduce((m, s) => Math.max(m, s.lane + 1), 0);
        return (
          <div key={dayKey(week[0])} className="relative border-b border-line">
            <div className="grid grid-cols-7">
              {week.map((day) => {
                const chips = dayChips(events, day, week[0]);
                const inMonth = isSameMonth(day, cursor);
                const today = isToday(day);
                const on = dayKey(day) === dayKey(selected);
                return (
                  <div
                    key={dayKey(day)}
                    className={cn("relative min-h-28 border-r border-line px-1 pb-1", !inMonth && "opacity-40")}
                    style={{ paddingTop: 40 + lanes * 36 }}
                    onClick={() => onSelect(day)}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(day);
                      }}
                      className={cn(
                        "absolute top-1 left-1 flex size-7 items-center justify-center rounded-full text-sm tabular-nums",
                        today && "bg-primary text-primary-fg",
                        on && !today && "bg-fg text-bg",
                      )}
                    >
                      {day.getDate()}
                    </button>
                    <div className="flex flex-col gap-0.5">
                      {chips.slice(0, 3).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(ev);
                          }}
                          className="truncate rounded-full bg-surface-2 px-1.5 text-left text-xs text-fg"
                        >
                          {ev.startTime} {ev.title}
                        </button>
                      ))}
                      {chips.length > 3 && <span className="text-xs text-muted">+{chips.length - 3}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-9">
              {spans.map((span) => {
                const todayCol = week.findIndex((d) => isToday(d));
                const hot = todayCol >= span.startCol && todayCol <= span.endCol;
                return (
                  <button
                    key={`${span.event.id}-${span.startCol}`}
                    type="button"
                    onClick={() => onEdit(span.event)}
                    className={cn(
                      "pointer-events-auto absolute flex h-8 items-center truncate rounded-full px-2 text-xs font-medium",
                      hot ? "bg-primary text-primary-fg" : "bg-fg text-bg",
                    )}
                    style={{
                      top: span.lane * 36,
                      left: `calc(${(span.startCol / 7) * 100}% + 3px)`,
                      width: `calc(${((span.endCol - span.startCol + 1) / 7) * 100}% - 6px)`,
                    }}
                  >
                    {span.event.allDay ? span.event.title : `${span.event.startTime} ${span.event.title}`}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WeekGrid({
  cursor,
  events,
  onEdit,
  onSelect,
}: {
  cursor: Date;
  events: CalEvent[];
  onEdit: (e: CalEvent) => void;
  onSelect: (d: Date) => void;
}) {
  const days = weekDays(cursor);
  const spans = weekSpans(events, days[0]);
  const lanes = spans.reduce((m, s) => Math.max(m, s.lane + 1), 0);
  const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[760px]">
        <div className="grid grid-cols-[52px_repeat(7,1fr)] border-b border-line">
          <div />
          {days.map((d) => (
            <button key={dayKey(d)} type="button" onClick={() => onSelect(d)} className="px-2 py-2 text-left">
              <span className="block text-xs tracking-widest text-muted uppercase">{DAYS[(d.getDay() + 6) % 7]}</span>
              <span className={cn("text-lg font-bold tabular-nums", isToday(d) && "text-primary")}>{d.getDate()}</span>
            </button>
          ))}
        </div>
        <div className="relative border-b border-line" style={{ minHeight: 28 + lanes * 26 }}>
          <div className="pointer-events-none absolute inset-x-[52px] top-1">
            {spans.map((span) => (
              <button
                key={`${span.event.id}-${span.startCol}`}
                type="button"
                onClick={() => onEdit(span.event)}
                className="pointer-events-auto absolute flex h-5 items-center truncate rounded-full bg-fg px-2 text-xs font-medium text-bg"
                style={{
                  top: span.lane * 26,
                  left: `calc(${(span.startCol / 7) * 100}% + 3px)`,
                  width: `calc(${((span.endCol - span.startCol + 1) / 7) * 100}% - 6px)`,
                }}
              >
                {span.event.title}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-[52px_repeat(7,1fr)]">
          <div>
            {hours.map((h) => (
              <div key={h} className="h-[52px] pr-2 text-right text-xs text-muted tabular-nums">
                {String(h).padStart(2, "0")}
              </div>
            ))}
          </div>
          {days.map((day) => {
            const timed = dayChips(events, day, days[0]).map((ev) => ({
              ev,
              start: toMin(ev.startTime),
              end: Math.max(toMin(ev.startTime) + 30, toMin(ev.endTime)),
            }));
            const placed = packIntervals(timed);
            return (
              <div key={dayKey(day)} className="relative border-l border-line" style={{ height: hours.length * PX }}>
                {placed.map((b) => {
                  const top = ((b.start - HOUR_START * 60) / 60) * PX;
                  const height = Math.max(28, ((b.end - b.start) / 60) * PX - 4);
                  const width = 100 / b.lanes;
                  return (
                    <button
                      key={b.ev.id}
                      type="button"
                      onClick={() => onEdit(b.ev)}
                      className="absolute overflow-hidden rounded-2xl bg-fg px-1.5 py-1 text-left text-xs text-bg"
                      style={{
                        top,
                        height,
                        left: `calc(${b.lane * width}% + 2px)`,
                        width: `calc(${width}% - 4px)`,
                      }}
                    >
                      <span className="block truncate font-medium">{b.ev.title}</span>
                      <span className="tabular-nums opacity-70">
                        {b.ev.startTime}–{b.ev.endTime}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DayAgenda({
  day,
  events,
  onEdit,
  onCreate,
}: {
  day: Date;
  events: CalEvent[];
  onEdit: (e: CalEvent) => void;
  onCreate: () => void;
}) {
  return (
    <aside className="expressive-inv border border-line bg-surface p-4">
      <p className="text-xs tracking-widest text-muted uppercase">Día</p>
      <h2 className="mb-3 text-2xl font-bold">{labelDay(day, "EEEE d")}</h2>
      <ul className="flex flex-col gap-2">
        {events.map((ev) => (
          <li key={ev.id}>
            <button type="button" onClick={() => onEdit(ev)} className="w-full rounded-2xl bg-bg px-3 py-2 text-left">
              <span className="block text-sm font-medium">{ev.title}</span>
              <span className="text-xs text-muted">
                {ev.allDay ? "Todo el día" : `${ev.startTime} – ${ev.endTime}`}
                {ev.repeat !== "none" ? " · se repite" : ""}
              </span>
            </button>
          </li>
        ))}
        {events.length === 0 && <li className="text-sm text-muted">Sin eventos.</li>}
      </ul>
      <Btn className="mt-4 w-full" tone="paper" onClick={onCreate}>
        Añadir en este día
      </Btn>
    </aside>
  );
}
