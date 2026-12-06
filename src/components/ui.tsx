import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export function Btn({
  tone = "solid",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "solid" | "ghost" | "paper" | "danger";
}) {
  const tones = {
    solid: "bg-primary text-primary-fg",
    ghost: "border border-line bg-transparent text-fg",
    paper: "bg-fg text-bg",
    danger: "border border-primary bg-transparent text-primary",
  };
  return (
    <button
      {...props}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium press",
        tones[tone],
        className,
      )}
    />
  );
}

export function IconBtn({
  label,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      {...props}
      aria-label={label}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full border border-line text-fg press",
        className,
      )}
    >
      {children}
    </button>
  );
}

const fieldClass =
  "h-11 w-full rounded-full border border-line bg-bg px-4 text-sm text-fg outline-none placeholder:text-muted focus:border-primary";

export function Field(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(fieldClass, props.className)} />;
}

export function Area(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(fieldClass, "h-24 rounded-3xl py-3", props.className)}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(fieldClass, props.className)} />;
}

export function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-xs tracking-wide text-muted">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button aria-label="Cerrar" className="absolute inset-0 bg-bg/80" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dlg-title"
        className="expressive relative z-10 max-h-[92dvh] w-full max-w-lg overflow-y-auto border border-line bg-surface p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="dlg-title" className="text-2xl font-bold">
            {title}
          </h2>
          <IconBtn label="Cerrar" onClick={onClose}>
            <X className="size-5" />
          </IconBtn>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PageHead({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-medium tracking-widest text-muted uppercase">{kicker}</p>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      </div>
      {children}
    </header>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="expressive border border-dashed border-line px-5 py-10 text-center">
      <p className="font-display text-xl font-bold">{title}</p>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </div>
  );
}

export function Seg({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex rounded-full border border-line bg-bg p-1">
      {options.map((op) => (
        <button
          key={op.id}
          type="button"
          onClick={() => onChange(op.id)}
          className={cn(
            "h-9 rounded-full px-3 text-sm",
            value === op.id ? "bg-fg text-bg" : "text-muted",
          )}
        >
          {op.label}
        </button>
      ))}
    </div>
  );
}
