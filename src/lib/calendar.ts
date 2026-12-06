import { addDays } from "date-fns";
import { dayKey, mondayIndex, parseDay, toMin } from "@/lib/dates";
import type { CalEvent } from "@/lib/types";

export type Span = {
  event: CalEvent;
  startCol: number;
  endCol: number;
  lane: number;
};

export function occursOn(ev: CalEvent, day: Date): boolean {
  const key = dayKey(day);
  if (key < ev.startDate) return false;
  if (ev.repeat === "none") return key <= (ev.endDate || ev.startDate);
  if (ev.endDate && key > ev.endDate) return false;
  if (ev.repeat === "daily") return true;
  if (ev.repeat === "weekdays") {
    const wd = day.getDay();
    return wd !== 0 && wd !== 6;
  }
  if (ev.repeat === "weekly") return day.getDay() === parseDay(ev.startDate).getDay();
  return false;
}

function pack(raw: Omit<Span, "lane">[]): Span[] {
  const sorted = [...raw].sort(
    (a, b) => a.startCol - b.startCol || b.endCol - b.startCol - (a.endCol - a.startCol),
  );
  const lanes: Span[][] = [];
  const placed: Span[] = [];
  for (const item of sorted) {
    let lane = lanes.findIndex(
      (row) => !row.some((o) => !(item.endCol < o.startCol || item.startCol > o.endCol)),
    );
    if (lane < 0) lane = lanes.length;
    const span: Span = { ...item, lane };
    if (!lanes[lane]) lanes[lane] = [];
    lanes[lane].push(span);
    placed.push(span);
  }
  return placed;
}

export function weekSpans(events: CalEvent[], weekStart: Date): Span[] {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const raw: Omit<Span, "lane">[] = [];
  for (const ev of events) {
    let run = -1;
    const flush = (end: number) => {
      if (run < 0) return;
      const multi = end > run;
      if (multi || ev.allDay) raw.push({ event: ev, startCol: run, endCol: end });
      run = -1;
    };
    for (let i = 0; i < 7; i++) {
      const on = occursOn(ev, days[i]);
      if (on && run < 0) run = i;
      if (!on && run >= 0) flush(i - 1);
    }
    if (run >= 0) flush(6);
  }
  return pack(raw);
}

export function dayChips(events: CalEvent[], day: Date, weekStart: Date): CalEvent[] {
  const col = mondayIndex(day);
  const spans = weekSpans(events, weekStart);
  return events.filter((ev) => {
    if (!occursOn(ev, day) || ev.allDay) return false;
    return !spans.some((s) => s.event.id === ev.id && col >= s.startCol && col <= s.endCol);
  });
}

export function eventsOn(events: CalEvent[], day: Date): CalEvent[] {
  return events
    .filter((ev) => occursOn(ev, day))
    .sort((a, b) => Number(b.allDay) - Number(a.allDay) || toMin(a.startTime) - toMin(b.startTime));
}

export function packIntervals<T extends { start: number; end: number }>(items: T[]) {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  const laneEnds: number[] = [];
  const placed = sorted.map((item) => {
    let lane = laneEnds.findIndex((end) => end <= item.start);
    if (lane < 0) {
      lane = laneEnds.length;
      laneEnds.push(item.end);
    } else {
      laneEnds[lane] = item.end;
    }
    return { ...item, lane };
  });
  const lanes = Math.max(1, laneEnds.length);
  return placed.map((p) => ({ ...p, lanes }));
}

export function nextUp(events: CalEvent[], from: Date): { event: CalEvent; when: Date } | null {
  for (let i = 0; i < 45; i++) {
    const day = addDays(from, i);
    const hits = eventsOn(events, day);
    for (const ev of hits) {
      const when = new Date(day);
      if (ev.allDay) {
        when.setHours(0, 0, 0, 0);
        if (i === 0 && from.getHours() > 20) continue;
        return { event: ev, when };
      }
      const [h, m] = ev.startTime.split(":").map(Number);
      when.setHours(h || 0, m || 0, 0, 0);
      if (when.getTime() >= from.getTime() - 60_000) return { event: ev, when };
    }
  }
  return null;
}
