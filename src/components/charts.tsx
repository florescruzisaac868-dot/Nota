import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Customized,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Candle } from "@/lib/metrics";

function axisTick(fill: string) {
  return { fill, fontSize: 11 };
}

export function CandleChart({ data, unit = "" }: { data: Candle[]; unit?: string }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">Todavía no hay suficientes días para una vela.</p>;
  }
  const min = Math.min(...data.map((d) => d.low));
  const max = Math.max(...data.map((d) => d.high));
  const pad = (max - min) * 0.18 || 1;
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="label" tick={axisTick("var(--color-muted)")} axisLine={false} tickLine={false} />
          <YAxis
            domain={[Math.max(0, min - pad), max + pad]}
            tick={axisTick("var(--color-muted)")}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip
            cursor={{ fill: "var(--color-surface-2)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const c = payload[0].payload as Candle;
              return (
                <div className="rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-fg">
                  <p className="mb-1 font-medium">{c.label}</p>
                  <p>Apertura {c.open.toFixed(1)}{unit}</p>
                  <p>Cierre {c.close.toFixed(1)}{unit}</p>
                  <p>Máximo {c.high.toFixed(1)}{unit}</p>
                  <p>Mínimo {c.low.toFixed(1)}{unit}</p>
                </div>
              );
            }}
          />
          <Bar dataKey="close" fill="transparent" legendType="none" />
          <Customized
            component={(raw) => {
              const props = raw as {
                xAxisMap?: Record<string, { scale: ((v: string) => number) & { bandwidth?: () => number } }>;
                yAxisMap?: Record<string, { scale: (v: number) => number }>;
              };
              return <CandleLayer rows={data} xAxisMap={props.xAxisMap} yAxisMap={props.yAxisMap} />;
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <p className="mt-2 text-xs text-muted">
        Vela hueca: el cierre queda por encima de la apertura. Vela roja: el cierre baja. Mecha: máximo y mínimo.
      </p>
    </div>
  );
}

function CandleLayer({
  rows,
  xAxisMap,
  yAxisMap,
}: {
  rows: Candle[];
  xAxisMap?: Record<string, { scale: ((v: string) => number) & { bandwidth?: () => number } }>;
  yAxisMap?: Record<string, { scale: (v: number) => number }>;
}) {
  const xAxis = xAxisMap && Object.values(xAxisMap)[0];
  const yAxis = yAxisMap && Object.values(yAxisMap)[0];
  if (!xAxis || !yAxis) return null;
  const bandwidth = xAxis.scale.bandwidth?.() ?? 18;
  return (
    <g>
      {rows.map((c) => {
        const x = xAxis.scale(c.label) + bandwidth / 2;
        const yHigh = yAxis.scale(c.high);
        const yLow = yAxis.scale(c.low);
        const yOpen = yAxis.scale(c.open);
        const yClose = yAxis.scale(c.close);
        const up = c.close >= c.open;
        const top = Math.min(yOpen, yClose);
        const h = Math.max(1.5, Math.abs(yClose - yOpen));
        const bodyW = Math.max(8, Math.min(16, bandwidth * 0.45));
        return (
          <g key={c.label}>
            <line
              x1={x}
              x2={x}
              y1={yHigh}
              y2={yLow}
              stroke="var(--color-fg)"
              strokeWidth={1.25}
            />
            <rect
              x={x - bodyW / 2}
              y={top}
              width={bodyW}
              height={h}
              rx={2}
              fill={up ? "transparent" : "var(--color-primary)"}
              stroke={up ? "var(--color-fg)" : "var(--color-primary)"}
              strokeWidth={1.5}
            />
          </g>
        );
      })}
    </g>
  );
}

export function LineTrend({
  data,
  dataKey,
  unit,
}: {
  data: { label: string; [key: string]: string | number }[];
  dataKey: string;
  unit?: string;
}) {
  if (data.length < 2) return <p className="text-sm text-muted">Hacen falta más marcas para la línea.</p>;
  return (
    <div className="h-56 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="label" tick={axisTick("var(--color-muted)")} axisLine={false} tickLine={false} />
          <YAxis tick={axisTick("var(--color-muted)")} axisLine={false} tickLine={false} width={40} />
          <Tooltip
            contentStyle={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-line)",
              borderRadius: 16,
              color: "var(--color-fg)",
            }}
            formatter={(value) => [`${value}${unit ?? ""}`, ""]}
          />
          <Line type="monotone" dataKey={dataKey} stroke="var(--color-primary)" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Bars({
  data,
  dataKey,
}: {
  data: { label: string; [key: string]: string | number }[];
  dataKey: string;
}) {
  if (data.length === 0) return <p className="text-sm text-muted">Sin barras todavía.</p>;
  return (
    <div className="h-56 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="label" tick={axisTick("var(--color-muted)")} axisLine={false} tickLine={false} />
          <YAxis tick={axisTick("var(--color-muted)")} axisLine={false} tickLine={false} width={32} />
          <Tooltip
            cursor={{ fill: "var(--color-surface-2)" }}
            contentStyle={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-line)",
              borderRadius: 16,
              color: "var(--color-fg)",
            }}
          />
          <Bar dataKey={dataKey} fill="var(--color-fg)" radius={[8, 8, 2, 2]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
