import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Btn, Field, Labeled, PageHead, Select } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useNota } from "@/lib/store";
import type { Priority } from "@/lib/types";

export const Route = createFileRoute("/tareas")({
  component: Tareas,
  head: () => ({ meta: [{ title: "Tareas · NŌTA" }] }),
});

const LISTS = ["Todas", "Hoy", "Personal", "Cubo", "Dibujo"];

function Tareas() {
  const tasks = useNota((s) => s.tasks);
  const addTask = useNota((s) => s.addTask);
  const toggleTask = useNota((s) => s.toggleTask);
  const removeTask = useNota((s) => s.removeTask);
  const [list, setList] = useState("Todas");
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("media");
  const [due, setDue] = useState("");
  const [bucket, setBucket] = useState("Hoy");
  const [hideDone, setHideDone] = useState(false);

  const shown = tasks
    .filter((t) => (list === "Todas" ? true : t.list === list))
    .filter((t) => (hideDone ? !t.done : true))
    .sort((a, b) => Number(a.done) - Number(b.done) || rank(a.priority) - rank(b.priority));

  const submit = () => {
    if (!title.trim()) return;
    addTask({ title: title.trim(), priority, due, list: bucket });
    setTitle("");
  };

  return (
    <div>
      <PageHead kicker="Pendientes" title="Tareas">
        <button type="button" className="text-sm text-muted" onClick={() => setHideDone((v) => !v)}>
          {hideDone ? "Mostrar hechas" : "Ocultar hechas"}
        </button>
      </PageHead>
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {LISTS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setList(name)}
            className={cn(
              "h-10 shrink-0 rounded-full px-4 text-sm",
              list === name ? "bg-fg text-bg" : "border border-line text-muted",
            )}
          >
            {name}
          </button>
        ))}
      </div>
      <form
        className="expressive mb-4 grid gap-3 border border-line bg-surface p-4 md:grid-cols-[1fr_140px_140px_150px_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Labeled label="Qué hay que hacer">
          <Field value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Escribe y entra" />
        </Labeled>
        <Labeled label="Lista">
          <Select value={bucket} onChange={(e) => setBucket(e.target.value)}>
            {LISTS.filter((l) => l !== "Todas").map((l) => (
              <option key={l}>{l}</option>
            ))}
          </Select>
        </Labeled>
        <Labeled label="Prioridad">
          <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </Select>
        </Labeled>
        <Labeled label="Fecha">
          <Field type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Labeled>
        <div className="flex items-end">
          <Btn type="submit" className="w-full">
            Añadir
          </Btn>
        </div>
      </form>
      <ul className="flex flex-col gap-2">
        {shown.map((t) => (
          <li key={t.id} className="flex items-center gap-3 rounded-3xl border border-line bg-surface px-3 py-2">
            <button
              type="button"
              aria-label={t.done ? "Marcar pendiente" : "Marcar hecha"}
              onClick={() => toggleTask(t.id)}
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-full border",
                t.done ? "border-fg bg-fg text-bg" : "border-line text-transparent",
              )}
            >
              <Check className="size-5" />
            </button>
            <div className="min-w-0 flex-1">
              <p className={cn("truncate text-sm", t.done && "text-muted line-through")}>{t.title}</p>
              <p className="text-xs text-muted">
                {t.list}
                {t.due ? ` · ${t.due}` : ""} · {t.priority}
              </p>
            </div>
            <i className={cn("size-2 shrink-0 rounded-full", t.priority === "alta" ? "bg-primary" : "bg-muted")} />
            <button type="button" aria-label="Eliminar" onClick={() => removeTask(t.id)} className="flex size-11 items-center justify-center text-muted">
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="text-sm text-muted">Lista limpia.</li>}
      </ul>
    </div>
  );
}

function rank(p: Priority) {
  if (p === "alta") return 0;
  if (p === "media") return 1;
  return 2;
}
