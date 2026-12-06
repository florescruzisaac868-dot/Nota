import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, Eraser, Redo2, Trash2, Undo2 } from "lucide-react";
import { Btn, PageHead, Seg } from "@/components/ui";
import { cn } from "@/lib/cn";
import { DRAW_PROMPTS, promptForDate } from "@/lib/prompts";
import { useNota } from "@/lib/store";

export const Route = createFileRoute("/dibujo")({
  component: Dibujo,
  head: () => ({ meta: [{ title: "Dibujo · NŌTA" }] }),
});

type Stroke = { color: string; size: number; erase: boolean; points: { x: number; y: number }[] };

const INKS = [
  { id: "paper", token: "--color-fg" },
  { id: "red", token: "--color-primary" },
  { id: "muted", token: "--color-muted" },
];

function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#f3efe7";
}

function Dibujo() {
  const logs = useNota((s) => s.drawLogs);
  const addDraw = useNota((s) => s.addDraw);
  const removeDraw = useNota((s) => s.removeDraw);
  const [index, setIndex] = useState(() => {
    const today = promptForDate(new Date());
    return Math.max(0, DRAW_PROMPTS.findIndex((p) => p.title === today.title));
  });
  const prompt = DRAW_PROMPTS[index % DRAW_PROMPTS.length];
  const [minutes, setMinutes] = useState(prompt.minutes);
  const [left, setLeft] = useState(prompt.minutes * 60);
  const [running, setRunning] = useState(false);
  const [ink, setInk] = useState(INKS[0]);
  const [size, setSize] = useState(4);
  const [erase, setErase] = useState(false);
  const [guide, setGuide] = useState("nada");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dprRef = useRef(1);
  const strokes = useRef<Stroke[]>([]);
  const undone = useRef<Stroke[]>([]);
  const current = useRef<Stroke | null>(null);

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = token("--color-surface");
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const s of strokes.current) paint(ctx, s);
    if (current.current) paint(ctx, current.current);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      dprRef.current = dpr;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      redraw();
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          setRunning(false);
          chime();
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const pos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const r = canvas.getBoundingClientRect();
    const dpr = dprRef.current;
    return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr };
  };

  const save = () => {
    const canvas = canvasRef.current;
    if (!canvas || strokes.current.length === 0) return;
    const out = document.createElement("canvas");
    out.width = 360;
    out.height = 270;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(canvas, 0, 0, 360, 270);
    addDraw({
      prompt: prompt.title,
      minutes: Math.max(1, Math.round((minutes * 60 - left) / 60) || minutes),
      at: new Date().toISOString(),
      thumb: out.toDataURL("image/jpeg", 0.62),
    });
  };

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div>
      <PageHead kicker="Práctica" title="Dibujo">
        <p className="font-display text-4xl font-extrabold tabular-nums">
          {mm}:{ss}
        </p>
      </PageHead>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="expressive border border-line bg-surface p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs tracking-widest text-muted uppercase">Prompt</p>
              <h2 className="text-3xl font-bold">{prompt.title}</h2>
              <p className="max-w-xl text-sm text-muted">{prompt.detail}</p>
            </div>
            <Btn
              tone="ghost"
              onClick={() => {
                const next = (index + 1) % DRAW_PROMPTS.length;
                setIndex(next);
                setMinutes(DRAW_PROMPTS[next].minutes);
                setLeft(DRAW_PROMPTS[next].minutes * 60);
                setRunning(false);
              }}
            >
              Siguiente
            </Btn>
          </div>
          <div className="relative">
            <canvas
              ref={canvasRef}
              className="h-[420px] w-full touch-none rounded-[1.5rem] bg-surface"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                undone.current = [];
                current.current = {
                  color: token(ink.token),
                  size: size * dprRef.current,
                  erase,
                  points: [pos(e)],
                };
                redraw();
              }}
              onPointerMove={(e) => {
                if (!current.current) return;
                current.current.points.push(pos(e));
                redraw();
              }}
              onPointerUp={() => {
                if (!current.current) return;
                strokes.current.push(current.current);
                current.current = null;
                redraw();
              }}
            />
            {guide !== "nada" && (
              <div
                className={cn(
                  "pointer-events-none absolute inset-0 rounded-[1.5rem]",
                  guide === "tercios" && "grid grid-cols-3 grid-rows-3",
                  guide === "cuadricula" && "grid grid-cols-6 grid-rows-4",
                )}
              >
                {Array.from({ length: guide === "tercios" ? 9 : 24 }).map((_, i) => (
                  <i key={i} className="border border-fg/15" />
                ))}
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {INKS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={c.id}
                onClick={() => {
                  setInk(c);
                  setErase(false);
                }}
                className={cn("size-11 rounded-full border", ink.id === c.id && !erase ? "border-fg" : "border-line")}
                style={{ background: `var(${c.token})` }}
              />
            ))}
            <button
              type="button"
              aria-label="Goma"
              onClick={() => setErase((v) => !v)}
              className={cn("flex size-11 items-center justify-center rounded-full border", erase ? "border-fg bg-fg text-bg" : "border-line")}
            >
              <Eraser className="size-4" />
            </button>
            <label className="flex items-center gap-2 text-xs text-muted">
              Grosor
              <input
                type="range"
                min={2}
                max={18}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
              />
            </label>
            <Btn
              tone="ghost"
              onClick={() => {
                undone.current.push(strokes.current.pop() as Stroke);
                redraw();
              }}
              aria-label="Deshacer"
            >
              <Undo2 className="size-4" />
            </Btn>
            <Btn
              tone="ghost"
              onClick={() => {
                const s = undone.current.pop();
                if (s) strokes.current.push(s);
                redraw();
              }}
              aria-label="Rehacer"
            >
              <Redo2 className="size-4" />
            </Btn>
            <Btn
              tone="ghost"
              onClick={() => {
                strokes.current = [];
                undone.current = [];
                redraw();
              }}
            >
              Limpiar
            </Btn>
          </div>
        </section>
        <aside className="flex flex-col gap-3">
          <section className="expressive border border-line bg-surface p-4">
            <p className="text-xs tracking-widest text-muted uppercase">Tiempo</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[1, 2, 5, 10, 25].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMinutes(m);
                    setLeft(m * 60);
                    setRunning(false);
                  }}
                  className={cn(
                    "h-10 rounded-full px-3 text-sm",
                    minutes === m ? "bg-fg text-bg" : "border border-line text-muted",
                  )}
                >
                  {m} min
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <Btn onClick={() => setRunning((v) => !v)}>{running ? "Pausa" : "Empezar"}</Btn>
              <Btn
                tone="paper"
                onClick={() => {
                  setRunning(false);
                  save();
                }}
              >
                <Download className="size-4" />
                Guardar
              </Btn>
            </div>
            <Seg
              value={guide}
              onChange={setGuide}
              options={[
                { id: "nada", label: "Liso" },
                { id: "tercios", label: "Tercios" },
                { id: "cuadricula", label: "Cuadrícula" },
              ]}
            />
          </section>
          <section className="expressive-inv border border-line bg-surface p-4">
            <h2 className="mb-3 text-xl font-bold">Sesiones</h2>
            <ul className="flex flex-col gap-3">
              {logs.map((log) => (
                <li key={log.id} className="flex gap-3">
                  {log.thumb ? (
                    <img src={log.thumb} alt="" className="h-16 w-20 rounded-xl object-cover" />
                  ) : (
                    <div className="h-16 w-20 rounded-xl bg-bg" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{log.prompt}</p>
                    <p className="text-xs text-muted">{log.minutes} min</p>
                  </div>
                  <button type="button" aria-label="Quitar" onClick={() => removeDraw(log.id)} className="text-muted">
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
              {logs.length === 0 && <li className="text-sm text-muted">Tu cuaderno está en blanco.</li>}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

function paint(ctx: CanvasRenderingContext2D, s: Stroke) {
  if (s.points.length === 0) return;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = s.erase ? token("--color-surface") : s.color;
  ctx.lineWidth = s.size;
  ctx.beginPath();
  ctx.moveTo(s.points[0].x, s.points[0].y);
  for (const p of s.points.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
}

function chime() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 523;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.4);
  } catch {
    /* ignore */
  }
}
