import { applyAlg, solvedCube, toNet, type CubeNet } from "@/lib/cube";

const COLOR: Record<string, string> = {
  w: "var(--sticker-w)",
  y: "var(--sticker-y)",
  g: "var(--sticker-g)",
  b: "var(--sticker-b)",
  r: "var(--sticker-r)",
  o: "var(--sticker-o)",
};

const CELL = 18;
const GAP = 2;

function Face({
  grid,
  x,
  y,
}: {
  grid: string[][];
  x: number;
  y: number;
}) {
  return (
    <g>
      {grid.map((row, r) =>
        row.map((c, col) => (
          <rect
            key={`${r}-${col}`}
            x={x + col * (CELL + GAP)}
            y={y + r * (CELL + GAP)}
            width={CELL}
            height={CELL}
            rx={3}
            fill={COLOR[c] ?? "var(--color-line)"}
          />
        )),
      )}
    </g>
  );
}

export function CubeNet({ scramble }: { scramble: string }) {
  let net: CubeNet;
  try {
    net = toNet(applyAlg(solvedCube(), scramble));
  } catch {
    return null;
  }
  const step = 3 * (CELL + GAP) + 8;
  const w = step * 4 - 8;
  const h = step * 3 - 8;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full max-w-xs" role="img" aria-label="Cubo mezclado">
      <Face grid={net.U} x={step} y={0} />
      <Face grid={net.L} x={0} y={step} />
      <Face grid={net.F} x={step} y={step} />
      <Face grid={net.R} x={step * 2} y={step} />
      <Face grid={net.B} x={step * 3} y={step} />
      <Face grid={net.D} x={step} y={step * 2} />
    </svg>
  );
}
