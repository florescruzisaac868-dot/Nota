import { addDays } from "date-fns";
import { dayKey } from "@/lib/dates";
import type { HabitIcon, NotaData, Puzzle, ScheduleBlock, Solve, TrackTag } from "@/lib/types";

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function atHour(day: Date, hour: number, minute: number) {
  const d = new Date(day);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createSeed(): NotaData {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const key = (offset: number) => dayKey(addDays(today, offset));
  const rng = mulberry32(20261124);

  const blocks: ScheduleBlock[] = [];
  const pushBlock = (title: string, days: number[], startMin: number, endMin: number) => {
    for (const day of days) blocks.push({ id: `b-${title}-${day}-${startMin}`, title, day, startMin, endMin });
  };
  pushBlock("Correr", [0, 2, 4], 7 * 60 + 15, 8 * 60);
  pushBlock("Trabajo profundo", [0, 1, 2, 3, 4], 9 * 60, 13 * 60 + 30);
  pushBlock("Estudio", [0, 1, 2, 3, 4], 15 * 60, 17 * 60 + 30);
  pushBlock("Taller de dibujo", [1, 3], 18 * 60 + 30, 20 * 60);
  pushBlock("Cubo con amigos", [5], 11 * 60, 13 * 60);
  pushBlock("Lectura", [0, 1, 2, 3, 4, 6], 21 * 60 + 30, 22 * 60 + 15);

  const habitMeta: { id: string; name: string; icon: HabitIcon; bias: number }[] = [
    { id: "h1", name: "Agua", icon: "droplets", bias: 0.85 },
    { id: "h2", name: "Cubo", icon: "box", bias: 0.7 },
    { id: "h3", name: "Dibujar", icon: "pencil", bias: 0.55 },
    { id: "h4", name: "Leer", icon: "book", bias: 0.6 },
    { id: "h5", name: "Dormir antes de las 23:30", icon: "moon", bias: 0.5 },
    { id: "h6", name: "Mañana sin redes", icon: "phone", bias: 0.62 },
  ];
  const habits = habitMeta.map((h) => {
    const logs: Record<string, boolean> = {};
    for (let i = 27; i >= 0; i--) {
      if (rng() < h.bias) logs[key(-i)] = true;
    }
    logs[key(0)] = h.id === "h1" || h.id === "h2";
    return { id: h.id, name: h.name, icon: h.icon, logs };
  });

  const solves: Solve[] = [];
  let base = 22.5;
  for (let day = 14; day >= 0; day--) {
    const n = 2 + Math.floor(rng() * 3);
    for (let j = 0; j < n; j++) {
      base = Math.max(13.2, base - rng() * 0.18);
      const noise = (rng() - 0.45) * 4.2;
      let sec = Math.max(11.4, base + noise);
      let penalty: "ok" | "plus2" | "dnf" = "ok";
      if (rng() > 0.93) penalty = "plus2";
      if (rng() > 0.985) penalty = "dnf";
      solves.push({
        id: `sv-${day}-${j}`,
        sessionId: "s-3x3",
        puzzle: "3x3" as Puzzle,
        ms: Math.round(sec * 1000),
        penalty,
        scramble: "R U R' U' F2 D L B' U2 R",
        at: atHour(addDays(today, -day), 21, 5 + j * 3),
        note: "",
      });
    }
  }
  for (let i = 0; i < 8; i++) {
    solves.push({
      id: `oh-${i}`,
      sessionId: "s-oh",
      puzzle: "OH",
      ms: Math.round((24 + rng() * 10) * 1000),
      penalty: "ok" as const,
      scramble: "L U2 R' F2 D B U'",
      at: atHour(addDays(today, -i * 2), 22, 10),
      note: "",
    });
  }

  const pomos = [];
  for (let day = 16; day >= 0; day--) {
    const count = day % 6 === 0 ? 1 : 2 + Math.floor(rng() * 3);
    for (let j = 0; j < count; j++) {
      pomos.push({
        id: `p-${day}-${j}`,
        minutes: 25,
        at: atHour(addDays(today, -day), 10 + j, 0),
        label: j % 2 === 0 ? "Trabajo profundo" : "Estudio",
      });
    }
  }

  const detox = [];
  for (let day = 27; day >= 1; day--) {
    const screen = Math.round(110 + rng() * 140);
    detox.push({
      date: key(-day),
      screenMin: screen,
      offlineMin: Math.round(20 + rng() * 70),
      socialMin: Math.round(20 + rng() * 80),
      shortsMin: Math.round(rng() * 50),
      morningFree: rng() > 0.35,
      noBedPhone: rng() > 0.4,
      logged: true,
    });
  }

  const tracks: NotaData["tracks"] = [
    ["Says", "Nils Frahm", "Spaces", 8, "foco"],
    ["Near Light", "Ólafur Arnalds", "Island Songs", 5, "calma"],
    ["Time (You and I)", "Khruangbin", "Mordechai", 6, "noche"],
    ["Kerala", "Bonobo", "Migration", 4, "foco"],
    ["Glue", "Bicep", "Bicep", 6, "energia"],
    ["So What", "Miles Davis", "Kind of Blue", 9, "noche"],
    ["Merry Christmas Mr. Lawrence", "Ryuichi Sakamoto", "Soundtrack", 5, "calma"],
    ["La femme d'argent", "Air", "Moon Safari", 7, "noche"],
    ["Baby", "Four Tet", "Sixteen Oceans", 5, "foco"],
    ["LesAlpx", "Floating Points", "Crush", 4, "energia"],
    ["SAOKO", "Rosalía", "MOTOMAMI", 3, "energia"],
    ["Weightless", "Marconi Union", "Weightless", 8, "calma"],
  ].map((row, i) => ({
    id: `t${i}`,
    title: row[0] as string,
    artist: row[1] as string,
    album: row[2] as string,
    minutes: row[3] as number,
    tag: row[4] as TrackTag,
  }));

  return {
    events: [
      {
        id: "e-sprint",
        title: "Sprint NŌTA",
        startDate: key(-1),
        endDate: key(3),
        allDay: true,
        startTime: "09:00",
        endTime: "18:00",
        repeat: "none",
        notes: "Bloque seguido. La barra cruza los días.",
      },
      {
        id: "e-cubo",
        title: "Cubo",
        startDate: key(-14),
        endDate: key(21),
        allDay: false,
        startTime: "21:00",
        endTime: "21:40",
        repeat: "daily",
        notes: "Sesión corta. Se alarga porque cae en días consecutivos.",
      },
      {
        id: "e-dibujo",
        title: "Práctica de dibujo",
        startDate: key(-20),
        endDate: key(30),
        allDay: false,
        startTime: "19:00",
        endTime: "19:45",
        repeat: "weekdays",
        notes: "De lunes a viernes, una sola barra.",
      },
      {
        id: "e-revision",
        title: "Revisión semanal",
        startDate: key((4 - ((today.getDay() + 6) % 7) + 7) % 7 - 28),
        endDate: key(60),
        allDay: false,
        startTime: "18:00",
        endTime: "18:30",
        repeat: "weekly",
        notes: "Solo viernes.",
      },
      {
        id: "e-viaje",
        title: "Salida a la costa",
        startDate: key(3),
        endDate: key(6),
        allDay: true,
        startTime: "08:00",
        endTime: "20:00",
        repeat: "none",
        notes: "Viernes a lunes.",
      },
    ],
    blocks,
    tasks: [
      { id: "tk1", title: "Cerrar el horario de la semana", done: false, priority: "alta", due: key(0), list: "Hoy" },
      { id: "tk2", title: "Ao12 por debajo de 16s", done: false, priority: "media", due: key(1), list: "Cubo" },
      { id: "tk3", title: "Estudio de valores, 25 min", done: false, priority: "media", due: key(0), list: "Dibujo" },
      { id: "tk4", title: "Ordenar playlist de foco", done: true, priority: "baja", due: key(-1), list: "Personal" },
      { id: "tk5", title: "Dejar el teléfono fuera del cuarto", done: false, priority: "alta", due: key(0), list: "Hoy" },
      { id: "tk6", title: "Repasar PLL T, Y y Ja", done: false, priority: "media", due: key(2), list: "Cubo" },
      { id: "tk7", title: "Comprar papel de gramaje alto", done: false, priority: "baja", due: key(4), list: "Dibujo" },
      { id: "tk8", title: "Revisión del sprint", done: false, priority: "alta", due: key(3), list: "Hoy" },
    ],
    habits,
    sessions: [
      { id: "s-3x3", name: "Diaria 3x3", puzzle: "3x3", createdAt: atHour(addDays(today, -20), 9, 0) },
      { id: "s-oh", name: "OH noche", puzzle: "OH", createdAt: atHour(addDays(today, -12), 22, 0) },
    ],
    activeSessionId: "s-3x3",
    solves,
    inspection: true,
    knownAlgs: ["pll-t", "pll-ua", "oll-27", "oll-45"],
    drawLogs: [
      { id: "d1", prompt: "Taza y sombra", minutes: 10, at: atHour(addDays(today, -1), 19, 10), thumb: "" },
      { id: "d2", prompt: "Gesto de mano", minutes: 1, at: atHour(addDays(today, -2), 19, 0), thumb: "" },
      { id: "d3", prompt: "Perspectiva de pasillo", minutes: 15, at: atHour(addDays(today, -4), 19, 20), thumb: "" },
      { id: "d4", prompt: "Tres valores", minutes: 20, at: atHour(addDays(today, -6), 18, 40), thumb: "" },
    ],
    pomos,
    pomoSettings: { focus: 25, short: 5, long: 15, rounds: 4 },
    tracks,
    playlists: [
      { id: "pl1", name: "Foco profundo", trackIds: ["t0", "t3", "t8"] },
      { id: "pl2", name: "Noche baja", trackIds: ["t2", "t5", "t7"] },
      { id: "pl3", name: "Calma", trackIds: ["t1", "t6", "t11"] },
    ],
    detox,
    detoxGoal: 180,
  };
}
