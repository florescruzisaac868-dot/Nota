import { createFileRoute } from "@tanstack/react-router";
import { Bars, CandleChart, LineTrend } from "@/components/charts";
import { PageHead, Btn } from "@/components/ui";
import { dayKey } from "@/lib/dates";
import {
  candlesFromDaily,
  detoxDaily,
  habitDaily,
  pomoDaily,
  rollingAo5,
  solveCandles,
} from "@/lib/metrics";
import { useNota } from "@/lib/store";

export const Route = createFileRoute("/datos")({
  component: Datos,
  head: () => ({ meta: [{ title: "Datos · NŌTA" }] }),
});

function Datos() {
  const solves = useNota((s) => s.solves);
  const habits = useNota((s) => s.habits);
  const pomos = useNota((s) => s.pomos);
  const detox = useNota((s) => s.detox);
  const draws = useNota((s) => s.drawLogs);
  const active = useNota((s) => s.activeSessionId);
  const resetDemo = useNota((s) => s.resetDemo);
  const sessionSolves = solves.filter((s) => s.sessionId === active);
  const drawBars = Object.entries(
    draws.reduce<Record<string, number>>((acc, d) => {
      const key = dayKey(new Date(d.at)).slice(5);
      acc[key] = (acc[key] ?? 0) + d.minutes;
      return acc;
    }, {}),
  )
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([label, minutes]) => ({ label, minutes }));

  return (
    <div>
      <PageHead kicker="Lectura" title="Datos">
        <Btn tone="ghost" onClick={() => resetDemo()}>
          Restaurar ejemplo
        </Btn>
      </PageHead>
      <p className="mb-5 max-w-2xl text-sm text-muted">
        Las velas japonesas leen cuatro números: apertura, máximo, mínimo y cierre. Hueca si el cierre sube, roja si baja.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Cubo, por día" body="Primer y último solve del día, con la mecha entre el peor y el mejor.">
          <CandleChart data={solveCandles(sessionSolves)} unit="s" />
        </Card>
        <Card title="ao5" body="Media móvil de cinco solves, quitando el mejor y el peor.">
          <LineTrend data={rollingAo5(sessionSolves)} dataKey="ao" unit="s" />
        </Card>
        <Card title="Hábitos" body="Cuántos hábitos cerraste cada día, agrupados por semana.">
          <CandleChart data={candlesFromDaily(habitDaily(habits))} />
        </Card>
        <Card title="Foco" body="Minutos de pomodoro. La vela enseña cómo se movió la semana.">
          <CandleChart data={candlesFromDaily(pomoDaily(pomos))} unit=" min" />
        </Card>
        <Card title="Pantalla" body="Minutos registrados. Una vela alta es una semana irregular.">
          <CandleChart data={candlesFromDaily(detoxDaily(detox))} unit=" min" />
        </Card>
        <Card title="Dibujo" body="Minutos de práctica por día.">
          <Bars data={drawBars} dataKey="minutes" />
        </Card>
      </div>
    </div>
  );
}

function Card({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <section className="expressive border border-line bg-surface p-4 sm:p-5">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-1 mb-3 text-sm text-muted">{body}</p>
      {children}
    </section>
  );
}
