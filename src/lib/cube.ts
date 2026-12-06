import type { Penalty, Puzzle, Solve } from "@/lib/types";

export type Sticker = {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  c: string;
};

type Fn = (x: number, y: number, z: number) => [number, number, number];

const rotR: Fn = (x, y, z) => [x, z, -y];
const rotL: Fn = (x, y, z) => [x, -z, y];
const rotU: Fn = (x, y, z) => [z, y, -x];
const rotD: Fn = (x, y, z) => [-z, y, x];
const rotF: Fn = (x, y, z) => [y, -x, z];
const rotB: Fn = (x, y, z) => [-y, x, z];

const MOVES: Record<string, { mask: (s: Sticker) => boolean; fn: Fn }> = {
  R: { mask: (s) => s.x === 1, fn: rotR },
  L: { mask: (s) => s.x === -1, fn: rotL },
  U: { mask: (s) => s.y === 1, fn: rotU },
  D: { mask: (s) => s.y === -1, fn: rotD },
  F: { mask: (s) => s.z === 1, fn: rotF },
  B: { mask: (s) => s.z === -1, fn: rotB },
};

export function solvedCube(): Sticker[] {
  const out: Sticker[] = [];
  const faces: { n: [number, number, number]; c: string; axis: "x" | "y" | "z" }[] = [
    { n: [0, 1, 0], c: "w", axis: "y" },
    { n: [0, -1, 0], c: "y", axis: "y" },
    { n: [0, 0, 1], c: "g", axis: "z" },
    { n: [0, 0, -1], c: "b", axis: "z" },
    { n: [1, 0, 0], c: "r", axis: "x" },
    { n: [-1, 0, 0], c: "o", axis: "x" },
  ];
  for (const f of faces) {
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        const s: Sticker = { x: 0, y: 0, z: 0, nx: f.n[0], ny: f.n[1], nz: f.n[2], c: f.c };
        if (f.axis === "y") {
          s.y = f.n[1];
          s.x = a;
          s.z = b;
        } else if (f.axis === "z") {
          s.z = f.n[2];
          s.x = a;
          s.y = b;
        } else {
          s.x = f.n[0];
          s.y = b;
          s.z = a;
        }
        out.push(s);
      }
    }
  }
  return out;
}

function applyFn(s: Sticker, fn: Fn): Sticker {
  const [x, y, z] = fn(s.x, s.y, s.z);
  const [nx, ny, nz] = fn(s.nx, s.ny, s.nz);
  return { ...s, x, y, z, nx, ny, nz };
}

export function applyMove(stickers: Sticker[], face: string, times = 1): Sticker[] {
  const spec = MOVES[face];
  if (!spec) return stickers;
  let next = stickers;
  const n = ((times % 4) + 4) % 4;
  for (let i = 0; i < n; i++) {
    next = next.map((s) => (spec.mask(s) ? applyFn(s, spec.fn) : s));
  }
  return next;
}

export function applyAlg(stickers: Sticker[], alg: string): Sticker[] {
  let s = stickers;
  for (const raw of alg.split(/\s+/)) {
    if (!raw) continue;
    const m = raw.match(/^([URFDLB])(2'|2|'|’)?$/);
    if (!m) continue;
    const mod = m[2] ?? "";
    const times = mod === "2" || mod === "2'" ? 2 : mod === "'" || mod === "’" ? 3 : 1;
    s = applyMove(s, m[1], times);
  }
  return s;
}

export type FaceGrid = string[][];

export type CubeNet = {
  U: FaceGrid;
  L: FaceGrid;
  F: FaceGrid;
  R: FaceGrid;
  B: FaceGrid;
  D: FaceGrid;
};

function emptyGrid(): FaceGrid {
  return [
    ["", "", ""],
    ["", "", ""],
    ["", "", ""],
  ];
}

export function toNet(stickers: Sticker[]): CubeNet {
  const net: CubeNet = {
    U: emptyGrid(),
    L: emptyGrid(),
    F: emptyGrid(),
    R: emptyGrid(),
    B: emptyGrid(),
    D: emptyGrid(),
  };
  for (const s of stickers) {
    if (s.ny === 1) net.U[s.z + 1][s.x + 1] = s.c;
    else if (s.ny === -1) net.D[1 - s.z][s.x + 1] = s.c;
    else if (s.nz === 1) net.F[1 - s.y][s.x + 1] = s.c;
    else if (s.nx === 1) net.R[1 - s.y][1 - s.z] = s.c;
    else if (s.nx === -1) net.L[1 - s.y][s.z + 1] = s.c;
    else if (s.nz === -1) net.B[1 - s.y][1 - s.x] = s.c;
  }
  return net;
}

export function isSolved(stickers: Sticker[]): boolean {
  const net = toNet(stickers);
  return (Object.values(net) as FaceGrid[]).every((g) => {
    const c = g[1][1];
    return g.every((row) => row.every((cell) => cell === c && cell !== ""));
  });
}

function rand(rng: () => number, n: number) {
  return Math.floor(rng() * n);
}

function scrambleFaces(
  faces: string[],
  len: number,
  rng: () => number,
  opposite: Record<string, string>,
): string[] {
  const mods = ["", "'", "2"];
  const out: string[] = [];
  let prev = "";
  let prev2 = "";
  while (out.length < len) {
    const f = faces[rand(rng, faces.length)];
    if (f === prev) continue;
    if (opposite[f] === prev && f === prev2) continue;
    out.push(f + mods[rand(rng, 3)]);
    prev2 = prev;
    prev = f;
  }
  return out;
}

const OPP3: Record<string, string> = { U: "D", D: "U", R: "L", L: "R", F: "B", B: "F" };

export function makeScramble(puzzle: Puzzle, rng: () => number = Math.random): string {
  if (puzzle === "2x2") {
    return scrambleFaces(["R", "U", "F"], 9 + rand(rng, 3), rng, OPP3).join(" ");
  }
  if (puzzle === "3x3" || puzzle === "OH") {
    return scrambleFaces(["R", "L", "U", "D", "F", "B"], 20, rng, OPP3).join(" ");
  }
  if (puzzle === "4x4" || puzzle === "5x5") {
    const faces = ["U", "D", "L", "R", "F", "B", "Uw", "Rw", "Fw"];
    const mods = ["", "'", "2"];
    const out: string[] = [];
    let prev = "";
    const len = puzzle === "4x4" ? 40 : 60;
    while (out.length < len) {
      const f = faces[rand(rng, faces.length)];
      const base = f[0];
      if (base === prev[0]) continue;
      out.push(f + mods[rand(rng, 3)]);
      prev = f;
    }
    return out.join(" ");
  }
  if (puzzle === "Pyraminx") {
    const tips = ["u", "l", "r", "b"]
      .filter(() => rng() > 0.45)
      .map((t) => t + (rng() > 0.5 ? "'" : ""));
    const body = scrambleFaces(["U", "L", "R", "B"], 8, rng, { U: "", L: "", R: "", B: "" });
    return [...body, ...tips].join(" ");
  }
  if (puzzle === "Skewb") {
    return scrambleFaces(["R", "U", "L", "B"], 9, rng, { R: "", U: "", L: "", B: "" }).join(" ");
  }
  if (puzzle === "Megaminx") {
    const lines: string[] = [];
    for (let i = 0; i < 7; i++) {
      const moves: string[] = [];
      for (let j = 0; j < 10; j++) {
        const face = j % 2 === 0 ? "R" : "D";
        moves.push(face + (rng() > 0.5 ? "++" : "--"));
      }
      lines.push(`${moves.join(" ")} ${rng() > 0.5 ? "U" : "U'"}`);
    }
    return lines.join("  ");
  }
  if (puzzle === "Square-1") {
    const parts: string[] = [];
    const n = 10 + rand(rng, 3);
    for (let i = 0; i < n; i++) {
      const a = rand(rng, 12) - 5;
      const b = rand(rng, 12) - 5;
      parts.push(`(${a},${b})`);
      if (i < n - 1) parts.push("/");
    }
    return parts.join(" ");
  }
  const pins = ["UR", "DR", "DL", "UL", "U", "R", "D", "L", "ALL"];
  return pins.map((p) => `${p}${rand(rng, 7)}${rng() > 0.5 ? "+" : "-"}`).join(" ");
}

export function canShowNet(puzzle: Puzzle): boolean {
  return puzzle === "3x3" || puzzle === "OH" || puzzle === "2x2";
}

export function effectiveMs(s: Pick<Solve, "ms" | "penalty">): number | null {
  if (s.penalty === "dnf") return null;
  return s.ms + (s.penalty === "plus2" ? 2000 : 0);
}

export function formatMs(ms: number, digits = 2): string {
  if (!Number.isFinite(ms) || ms < 0) ms = 0;
  const total = ms / 1000;
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  const sec = s.toFixed(digits);
  const [whole, frac] = sec.split(".");
  const padded = whole.length < 2 && m > 0 ? whole.padStart(2, "0") : whole;
  return m > 0 ? `${m}:${padded}.${frac}` : `${padded}.${frac}`;
}

export function formatResult(s: Pick<Solve, "ms" | "penalty">): string {
  if (s.penalty === "dnf") return "DNF";
  const ms = effectiveMs(s);
  if (ms == null) return "DNF";
  return formatMs(ms);
}

export function parseTime(input: string): number | null {
  const t = input.trim().replace(",", ".");
  const m = t.match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const min = m[1] ? Number(m[1]) : 0;
  const sec = Number(m[2]);
  if (!Number.isFinite(sec) || sec < 0) return null;
  return Math.round((min * 60 + sec) * 1000);
}

export function wcaAverage(solves: Solve[], n: number): number | null {
  if (solves.length < n) return null;
  const slice = solves.slice(0, n);
  const trim = n >= 100 ? Math.ceil(n * 0.05) : 1;
  const times = slice.map((s) => effectiveMs(s));
  const dnfs = times.filter((t) => t == null).length;
  if (dnfs > trim) return null;
  const nums = times.map((t) => (t == null ? Number.POSITIVE_INFINITY : t));
  const sorted = [...nums].sort((a, b) => a - b);
  const kept = sorted.slice(trim, sorted.length - trim);
  if (kept.length === 0 || kept.some((t) => !Number.isFinite(t))) return null;
  return kept.reduce((a, b) => a + b, 0) / kept.length;
}

export function sessionStats(solves: Solve[]) {
  const valid = solves.map(effectiveMs).filter((t): t is number => t != null);
  const best = valid.length ? Math.min(...valid) : null;
  const worst = valid.length ? Math.max(...valid) : null;
  const mean = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  const chrono = [...solves].sort((a, b) => +new Date(a.at) - +new Date(b.at));
  const recent = [...chrono].reverse();
  return {
    count: solves.length,
    valid: valid.length,
    dnfs: solves.filter((s) => s.penalty === "dnf").length,
    best,
    worst,
    mean,
    ao5: wcaAverage(recent, 5),
    ao12: wcaAverage(recent, 12),
    ao50: wcaAverage(recent, 50),
    ao100: wcaAverage(recent, 100),
    chrono,
  };
}

export function formatStat(ms: number | null): string {
  if (ms == null) return "—";
  return formatMs(ms);
}

export const PUZZLES: Puzzle[] = [
  "3x3",
  "2x2",
  "4x4",
  "5x5",
  "OH",
  "Pyraminx",
  "Skewb",
  "Megaminx",
  "Square-1",
  "Clock",
];

export function penaltyLabel(p: Penalty): string {
  if (p === "plus2") return "+2";
  if (p === "dnf") return "DNF";
  return "OK";
}
