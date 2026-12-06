import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { ALGS } from "@/lib/algs";
import {
  PUZZLES,
  canShowNet,
  formatMs,
  formatResult,
  formatStat,
  makeScramble,
  parseTime,
  sessionStats,
} from "@/lib/cube";
import { CandleChart, LineTrend } from "@/components/charts";
import { CubeNet } from "@/components/cube-net";
import { Btn, Field, Labeled, Modal, PageHead, Seg, Select } from "@/components/ui";
import { cn } from "@/lib/cn";
import { rollingAo5, solveCandles } from "@/lib/metrics";
import { useNota } from "@/lib/store";
import type { Penalty, Puzzle, Solve } from "@/lib/types";

export const Route = createFileRoute("/cubo")({
  component: Cubo,
  head: () => ({ meta: [{ title: "Cubo · NŌTA" }] }),
});

type Phase = "idle" | "arming" | "inspect" | "running" | "done";

function Cubo() {
  const sessions = useNota((s) => s.sessions);
  const activeSessionId = useNota((s) => s.activeSessionId);
  const setActiveSession = useNota((s) => s.setActiveSession);
  const addSession = useNota((s) => s.addSession);
  const removeSession = useNota((s) => s.removeSession);
  const solves = useNota((s) => s.solves);
  const inspection = useNota((s) => s.inspection);
  const setInspection = useNota((s) => s.setInspection);
  const updateSolve = useNota((s) => s.updateSolve);
  const removeSolve = useNota((s) => s.removeSolve);
  const knownAlgs = useNota((s) => s.knownAlgs);
  const toggleAlg = useNota((s) => s.toggleAlg);

  const session = sessions.find((s) => s.id === activeSessionId) ?? sessions[0];
  const puzzle = session?.puzzle ?? "3x3";
  const mine = solves.filter((s) => s.sessionId === session?.id).sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const stats = sessionStats(mine);

  const [tab, setTab] = useState("timer");
  const [scramble, setScramble] = useState(() => makeScramble(puzzle));
  const [phase, setPhase] = useState<Phase>("idle");
  const [display, setDisplay] = useState("0.00");
  const [ready, setReady] = useState(false);
  const [frozen, setFrozen] = useState("");
  const [lastId, setLastId] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [manualTime, setManualTime] = useState("");
  const [sessionName, setSessionName] = useState("");
  const [algSet, setAlgSet] = useState("PLL");
  const [algQuery, setAlgQuery] = useState("");
  const [openAlg, setOpenAlg] = useState<string | null>(null);

  const phaseRef = useRef<Phase>("idle");
  const readyRef = useRef(false);
  const armAt = useRef(0);
  const inspectAt = useRef(0);
  const runAt = useRef(0);
  const pendingPlus = useRef(false);
  const finalized = useRef(false);
  const scrambleRef = useRef(scramble);
  const nextScramble = useRef(makeScramble(puzzle));
  const sessionRef = useRef(session);
  const inspectionRef = useRef(inspection);
  scrambleRef.current = scramble;
  sessionRef.current = session;
  inspectionRef.current = inspection;
  readyRef.current = ready;

  const setPh = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useEffect(() => {
    setScramble(makeScramble(puzzle));
    nextScramble.current = makeScramble(puzzle);
    setPh("idle");
    setDisplay("0.00");
    setFrozen("");
    // fresh scramble whenever the active puzzle changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  useEffect(() => {
    let id = 0;
    const loop = () => {
      const ph = phaseRef.current;
      const now = performance.now();
      if (ph === "arming") {
        const held = now - armAt.current;
        const ok = held >= 320;
        if (ok !== readyRef.current) {
          readyRef.current = ok;
          setReady(ok);
        }
        setDisplay(ok ? "0.00" : "···");
      } else if (ph === "inspect") {
        const elapsed = (now - inspectAt.current) / 1000;
        const left = 15 - elapsed;
        if (armAt.current) {
          const ok = now - armAt.current >= 320;
          if (ok !== readyRef.current) {
            readyRef.current = ok;
            setReady(ok);
          }
        }
        if (left <= -2 && !finalized.current) {
          finalized.current = true;
          commit(0, "dnf");
          setPh("done");
        } else {
          setDisplay(left > 0 ? String(Math.ceil(left)) : "+2");
        }
      } else if (ph === "running") {
        setDisplay(formatMs(now - runAt.current));
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);

  const commit = (ms: number, penalty: Penalty) => {
    const ses = sessionRef.current;
    if (!ses) return;
    const idSolve = useNota.getState().addSolve({
      sessionId: ses.id,
      puzzle: ses.puzzle,
      ms,
      penalty,
      scramble: scrambleRef.current,
      at: new Date().toISOString(),
      note: "",
    });
    setLastId(idSolve);
    setFrozen(penalty === "dnf" ? "DNF" : formatMs(ms + (penalty === "plus2" ? 2000 : 0)));
    nextScramble.current = makeScramble(ses.puzzle);
  };

  const startRun = () => {
    const elapsed = inspectionRef.current ? (performance.now() - inspectAt.current) / 1000 : 0;
    if (inspectionRef.current && elapsed >= 17) {
      if (!finalized.current) {
        finalized.current = true;
        commit(0, "dnf");
        setPh("done");
      }
      return;
    }
    pendingPlus.current = Boolean(inspectionRef.current && elapsed >= 15);
    runAt.current = performance.now();
    readyRef.current = false;
    setReady(false);
    setPh("running");
  };

  const stop = () => {
    const ms = Math.max(0, Math.round(performance.now() - runAt.current));
    commit(ms, pendingPlus.current ? "plus2" : "ok");
    setPh("done");
  };

  const press = () => {
    const ph = phaseRef.current;
    if (ph === "running") {
      stop();
      return;
    }
    if (ph === "idle" || ph === "done") {
      if (ph === "done") {
        const next = nextScramble.current || makeScramble(sessionRef.current?.puzzle ?? "3x3");
        scrambleRef.current = next;
        setScramble(next);
      }
      finalized.current = false;
      pendingPlus.current = false;
      readyRef.current = false;
      setReady(false);
      if (inspectionRef.current) {
        inspectAt.current = performance.now();
        armAt.current = 0;
        setPh("inspect");
      } else {
        armAt.current = performance.now();
        setPh("arming");
      }
      return;
    }
    if (ph === "inspect") {
      armAt.current = performance.now();
      readyRef.current = false;
      setReady(false);
    }
  };

  const release = () => {
    const ph = phaseRef.current;
    if (ph === "arming") {
      if (readyRef.current) startRun();
      else setPh("idle");
      return;
    }
    if (ph === "inspect" && armAt.current && readyRef.current) {
      startRun();
      return;
    }
    if (ph === "inspect") {
      armAt.current = 0;
      readyRef.current = false;
      setReady(false);
    }
  };

  const pressRef = useRef<() => void>(() => {});
  const releaseRef = useRef<() => void>(() => {});
  pressRef.current = press;
  releaseRef.current = release;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      if (e.repeat) return;
      pressRef.current();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      releaseRef.current();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const shown = phase === "done" ? frozen : display;
  const hot = (phase === "arming" && !ready) || (phase === "inspect" && !ready && display !== "0.00");
  const armed = ready && (phase === "arming" || phase === "inspect");

  const saveManual = () => {
    const ms = parseTime(manualTime);
    if (ms == null || !session) return;
    useNota.getState().addSolve({
      sessionId: session.id,
      puzzle: session.puzzle,
      ms,
      penalty: "ok",
      scramble: "manual",
      at: new Date().toISOString(),
      note: "",
    });
    setManualTime("");
    setManual(false);
  };

  const copyExport = async () => {
    const lines = mine
      .slice()
      .reverse()
      .map((s, i) => `${i + 1}. ${formatResult(s)}  ${s.scramble}`);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
    } catch {
      /* ignore */
    }
  };

  return (
    <div>
      <PageHead kicker="Speedcubing" title="Cubo">
        <Seg
          value={tab}
          onChange={setTab}
          options={[
            { id: "timer", label: "Timer" },
            { id: "tiempos", label: "Tiempos" },
            { id: "algs", label: "Algoritmos" },
          ]}
        />
      </PageHead>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select
          className="max-w-xs"
          value={session?.id ?? ""}
          onChange={(e) => setActiveSession(e.target.value)}
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {s.puzzle}
            </option>
          ))}
        </Select>
        <Field
          className="max-w-[180px]"
          value={sessionName}
          placeholder="Nueva sesión"
          onChange={(e) => setSessionName(e.target.value)}
        />
        <Select
          className="max-w-[120px]"
          value={puzzle}
          onChange={(e) => {
            const name = sessionName.trim() || e.target.value;
            addSession(name, e.target.value as Puzzle);
            setSessionName("");
          }}
        >
          {PUZZLES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </Select>
        {sessions.length > 1 && session && (
          <Btn tone="ghost" onClick={() => removeSession(session.id)}>
            Borrar sesión
          </Btn>
        )}
      </div>

      {tab === "timer" && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="expressive border border-line bg-surface p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-xl text-center font-display text-xl leading-snug font-bold sm:text-left sm:text-2xl">
                {scramble}
              </p>
              <button
                type="button"
                className="text-sm text-muted"
                onClick={() => setInspection(!inspection)}
              >
                Inspección {inspection ? "15s" : "off"}
              </button>
            </div>
            {canShowNet(puzzle) && phase !== "running" && (
              <div className="mb-4 flex justify-center">
                <CubeNet scramble={scramble} />
              </div>
            )}
            <div
              role="button"
              tabIndex={0}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                press();
              }}
              onPointerUp={release}
              onPointerCancel={release}
              className={cn(
                "flex h-64 w-full touch-none items-center justify-center rounded-[2rem] select-none sm:h-80",
                armed ? "bg-fg text-bg" : "bg-bg text-fg",
                hot && "text-primary",
              )}
            >
              <span className="font-display text-6xl font-extrabold tabular-nums sm:text-8xl" aria-live="polite">
                {shown}
              </span>
            </div>
            <p className="mt-3 text-center text-xs text-muted">
              Mantén espacio o el dedo hasta que invierta el color. Suelta para empezar. Toca para parar.
              {inspection ? " Con inspección, el primer toque cuenta 15 segundos." : ""}
            </p>
            {phase === "done" && lastId && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Btn tone="ghost" onClick={() => updateSolve(lastId, { penalty: "ok" })}>
                  OK
                </Btn>
                <Btn tone="ghost" onClick={() => patchPenalty(lastId, mine, "plus2", updateSolve, setFrozen)}>
                  +2
                </Btn>
                <Btn tone="danger" onClick={() => { updateSolve(lastId, { penalty: "dnf" }); setFrozen("DNF"); }}>
                  DNF
                </Btn>
                <Btn
                  tone="ghost"
                  onClick={() => {
                    removeSolve(lastId);
                    setLastId(null);
                    setPh("idle");
                    setFrozen("");
                  }}
                >
                  Eliminar
                </Btn>
              </div>
            )}
            <div className="mt-4 flex justify-center gap-2">
              <Btn tone="ghost" onClick={() => { const n = makeScramble(puzzle); setScramble(n); scrambleRef.current = n; }}>
                Otra mezcla
              </Btn>
              <Btn tone="paper" onClick={() => setManual(true)}>
                Tiempo manual
              </Btn>
            </div>
          </section>
          <StatsCard stats={stats} />
        </div>
      )}

      {tab === "tiempos" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="expressive border border-line bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Lista</h2>
              <button type="button" className="text-sm text-muted" onClick={() => void copyExport()}>
                Copiar
              </button>
            </div>
            <ul className="max-h-[520px] overflow-y-auto">
              {mine.map((s, i) => (
                <SolveRow key={s.id} solve={s} index={mine.length - i} onUpdate={updateSolve} onRemove={removeSolve} />
              ))}
              {mine.length === 0 && <li className="text-sm text-muted">Aún no hay solves en esta sesión.</li>}
            </ul>
          </section>
          <section className="expressive border border-line bg-surface p-4">
            <h2 className="mb-1 text-2xl font-bold">Velas del día</h2>
            <p className="mb-3 text-sm text-muted">Apertura: primer solve. Cierre: último. Mecha: el más lento y el más rápido.</p>
            <CandleChart data={solveCandles(mine)} unit="s" />
            <h3 className="mt-6 mb-2 text-lg font-bold">ao5 móvil</h3>
            <LineTrend data={rollingAo5(mine)} dataKey="ao" unit="s" />
          </section>
        </div>
      )}

      {tab === "algs" && (
        <section>
          <div className="mb-4 flex flex-wrap gap-2">
            <Seg
              value={algSet}
              onChange={setAlgSet}
              options={[
                { id: "PLL", label: "PLL" },
                { id: "OLL", label: "OLL" },
              ]}
            />
            <Field
              className="max-w-xs"
              value={algQuery}
              placeholder="Buscar"
              onChange={(e) => setAlgQuery(e.target.value)}
            />
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {ALGS.filter((a) => a.set === algSet && `${a.name} ${a.hint}`.toLowerCase().includes(algQuery.toLowerCase())).map(
              (a) => {
                const known = knownAlgs.includes(a.id);
                const open = openAlg === a.id;
                return (
                  <li key={a.id} className="expressive border border-line bg-surface p-4">
                    <button type="button" className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setOpenAlg(open ? null : a.id)}>
                      <span>
                        <span className="block font-display text-xl font-bold">{a.name}</span>
                        <span className="text-xs text-muted">{a.hint}</span>
                      </span>
                      <span className={cn("rounded-full px-2 py-1 text-xs", known ? "bg-fg text-bg" : "border border-line text-muted")}>
                        {known ? "Lo sé" : "Repasar"}
                      </span>
                    </button>
                    {open && (
                      <div className="mt-3">
                        <p className="font-display text-lg font-bold">{a.alg}</p>
                        <Btn className="mt-3" tone="ghost" onClick={() => toggleAlg(a.id)}>
                          {known ? "Marcar para repasar" : "Marcar como sabido"}
                        </Btn>
                      </div>
                    )}
                  </li>
                );
              },
            )}
          </ul>
        </section>
      )}

      <Modal open={manual} onClose={() => setManual(false)} title="Tiempo manual">
        <div className="flex flex-col gap-3">
          <Labeled label="Tiempo (ss.xx o m:ss.xx)">
            <Field value={manualTime} onChange={(e) => setManualTime(e.target.value)} placeholder="12.34" />
          </Labeled>
          <Btn onClick={saveManual}>Guardar</Btn>
        </div>
      </Modal>
    </div>
  );
}

function patchPenalty(
  id: string,
  solves: Solve[],
  penalty: Penalty,
  update: (id: string, patch: Partial<Solve>) => void,
  setFrozen: (v: string) => void,
) {
  const s = solves.find((x) => x.id === id);
  update(id, { penalty });
  if (!s) return;
  setFrozen(penalty === "dnf" ? "DNF" : formatMs(s.ms + 2000));
}

function StatsCard({
  stats,
}: {
  stats: ReturnType<typeof sessionStats>;
}) {
  const rows = [
    ["Solves", String(stats.count)],
    ["DNF", String(stats.dnfs)],
    ["Mejor", formatStat(stats.best)],
    ["Peor", formatStat(stats.worst)],
    ["Media", formatStat(stats.mean)],
    ["ao5", formatStat(stats.ao5)],
    ["ao12", formatStat(stats.ao12)],
    ["ao100", formatStat(stats.ao100)],
  ];
  return (
    <aside className="expressive-inv border border-line bg-surface p-4">
      <h2 className="mb-3 text-2xl font-bold">Sesión</h2>
      <dl className="grid grid-cols-2 gap-3">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs tracking-widest text-muted uppercase">{k}</dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

function SolveRow({
  solve,
  index,
  onUpdate,
  onRemove,
}: {
  solve: Solve;
  index: number;
  onUpdate: (id: string, patch: Partial<Solve>) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <li className="flex items-center gap-2 border-b border-line py-2 text-sm">
      <span className="w-8 text-muted tabular-nums">{index}</span>
      <span className="w-24 font-display text-lg font-bold tabular-nums">{formatResult(solve)}</span>
      <span className="min-w-0 flex-1 truncate text-xs text-muted">{solve.scramble}</span>
      <button type="button" className="text-xs text-muted" onClick={() => onUpdate(solve.id, { penalty: solve.penalty === "plus2" ? "ok" : "plus2" })}>
        +2
      </button>
      <button type="button" className="text-xs text-muted" onClick={() => onUpdate(solve.id, { penalty: solve.penalty === "dnf" ? "ok" : "dnf" })}>
        DNF
      </button>
      <button type="button" aria-label="Eliminar solve" onClick={() => onRemove(solve.id)} className="flex size-10 items-center justify-center text-muted">
        <Trash2 className="size-4" />
      </button>
    </li>
  );
}
