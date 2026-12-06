import { addDays, startOfWeek } from "date-fns";
import { dayKey, parseDay } from "@/lib/dates";
import { effectiveMs } from "@/lib/cube";
import type { DetoxDay, Habit, PomoLog, Solve } from "@/lib/types";

export type Candle = {
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
};

function weekKey(d: Date): string {
  return dayKey(startOfWeek(d, { weekStartsOn: 1 }));
}

export function candlesFromDaily(points: { date: string; value: number }[], weeks = 8): Candle[] {
  const buckets = new Map<string, number[]>();
  for (const p of points) {
    const key = weekKey(parseDay(p.date));
    const arr = buckets.get(key) ?? [];
    arr.push(p.value);
    buckets.set(key, arr);
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-weeks)
    .map(([key, values]) => ({
      label: key.slice(5),
      open: values[0],
      close: values[values.length - 1],
      high: Math.max(...values),
      low: Math.min(...values),
    }));
}

export function solveCandles(solves: Solve[]): Candle[] {
  const chrono = [...solves].sort((a, b) => +new Date(a.at) - +new Date(b.at));
  const by = new Map<string, number[]>();
  for (const s of chrono) {
    const ms = effectiveMs(s);
    if (ms == null) continue;
    const key = dayKey(new Date(s.at));
    const arr = by.get(key) ?? [];
    arr.push(ms / 1000);
    by.set(key, arr);
  }
  return [...by.entries()].slice(-18).map(([key, values]) => ({
    label: key.slice(5),
    open: values[0],
    close: values[values.length - 1],
    high: Math.max(...values),
    low: Math.min(...values),
  }));
}

export function habitDaily(habits: Habit[], days = 28): { date: string; value: number }[] {
  const today = new Date();
  const out: { date: string; value: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(today, -i);
    const key = dayKey(d);
    out.push({ date: key, value: habits.filter((h) => h.logs[key]).length });
  }
  return out;
}

export function pomoDaily(pomos: PomoLog[], days = 28): { date: string; value: number }[] {
  const today = new Date();
  const out: { date: string; value: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(today, -i);
    const key = dayKey(d);
    const sum = pomos
      .filter((p) => dayKey(new Date(p.at)) === key)
      .reduce((a, p) => a + p.minutes, 0);
    out.push({ date: key, value: sum });
  }
  return out;
}

export function detoxDaily(rows: DetoxDay[]): { date: string; value: number }[] {
  return [...rows]
    .filter((r) => r.logged)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({ date: r.date, value: r.screenMin }));
}

export function rollingAo5(solves: Solve[]): { label: string; ao: number }[] {
  const chrono = [...solves].sort((a, b) => +new Date(a.at) - +new Date(b.at));
  const points: { label: string; ao: number }[] = [];
  for (let i = 4; i < chrono.length; i++) {
    const window = chrono.slice(i - 4, i + 1);
    const times = window.map(effectiveMs);
    if (times.some((t) => t == null)) continue;
    const nums = times as number[];
    const sorted = [...nums].sort((a, b) => a - b);
    const kept = sorted.slice(1, -1);
    const avg = kept.reduce((a, b) => a + b, 0) / kept.length / 1000;
    points.push({ label: String(i + 1), ao: Math.round(avg * 100) / 100 });
  }
  return points.slice(-30);
}
