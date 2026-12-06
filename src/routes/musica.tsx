import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { CandleChart } from "@/components/charts";
import { Btn, Field, Labeled, PageHead, Seg, Select } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dayKey } from "@/lib/dates";
import { candlesFromDaily, detoxDaily } from "@/lib/metrics";
import { useNota } from "@/lib/store";
import type { Track, TrackTag } from "@/lib/types";

export const Route = createFileRoute("/musica")({
  component: Musica,
  head: () => ({ meta: [{ title: "Música · NŌTA" }] }),
});

const TAGS: TrackTag[] = ["foco", "calma", "energia", "noche"];

function Musica() {
  const [tab, setTab] = useState("musica");
  return (
    <div>
      <PageHead kicker="Escucha y silencio" title={tab === "musica" ? "Música" : "Detox"}>
        <Seg
          value={tab}
          onChange={setTab}
          options={[
            { id: "musica", label: "Biblioteca" },
            { id: "detox", label: "Detox" },
          ]}
        />
      </PageHead>
      {tab === "musica" ? <Library /> : <Detox />}
    </div>
  );
}

function Library() {
  const tracks = useNota((s) => s.tracks);
  const playlists = useNota((s) => s.playlists);
  const addTrack = useNota((s) => s.addTrack);
  const removeTrack = useNota((s) => s.removeTrack);
  const addPlaylist = useNota((s) => s.addPlaylist);
  const removePlaylist = useNota((s) => s.removePlaylist);
  const togglePlaylistTrack = useNota((s) => s.togglePlaylistTrack);
  const movePlaylistTrack = useNota((s) => s.movePlaylistTrack);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("artist");
  const [tag, setTag] = useState("todas");
  const [playlistId, setPlaylistId] = useState(playlists[0]?.id ?? "");
  const [draft, setDraft] = useState({ title: "", artist: "", album: "", minutes: "4", tag: "foco" as TrackTag });
  const [listName, setListName] = useState("");

  const playlist = playlists.find((p) => p.id === playlistId) ?? playlists[0];
  const filtered = tracks
    .filter((t) => (tag === "todas" ? true : t.tag === tag))
    .filter((t) => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => compare(a, b, sort));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="expressive border border-line bg-surface p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          <Field className="max-w-xs" value={q} placeholder="Buscar" onChange={(e) => setQ(e.target.value)} />
          <Select className="max-w-[140px]" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="artist">Artista</option>
            <option value="title">Tema</option>
            <option value="album">Álbum</option>
            <option value="minutes">Duración</option>
            <option value="tag">Etiqueta</option>
          </Select>
          <Select className="max-w-[140px]" value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="todas">Todas</option>
            {TAGS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
        <ul className="flex flex-col">
          {filtered.map((t) => (
            <li key={t.id} className="flex items-center gap-3 border-b border-line py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t.title}</p>
                <p className="truncate text-xs text-muted">
                  {t.artist} · {t.album}
                </p>
              </div>
              <span className="rounded-full border border-line px-2 py-1 text-xs text-muted">{t.tag}</span>
              <span className="w-10 text-right text-xs tabular-nums text-muted">{t.minutes}m</span>
              {playlist && (
                <button
                  type="button"
                  className={cn(
                    "h-9 rounded-full px-3 text-xs",
                    playlist.trackIds.includes(t.id) ? "bg-fg text-bg" : "border border-line text-muted",
                  )}
                  onClick={() => togglePlaylistTrack(playlist.id, t.id)}
                >
                  {playlist.trackIds.includes(t.id) ? "En lista" : "Añadir"}
                </button>
              )}
              <button type="button" aria-label="Quitar tema" onClick={() => removeTrack(t.id)} className="text-muted">
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-4 grid gap-2 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.title.trim() || !draft.artist.trim()) return;
            addTrack({
              title: draft.title.trim(),
              artist: draft.artist.trim(),
              album: draft.album.trim() || "Suelto",
              minutes: Math.max(1, Number(draft.minutes) || 1),
              tag: draft.tag,
            });
            setDraft({ ...draft, title: "", artist: "", album: "" });
          }}
        >
          <Field placeholder="Tema" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <Field placeholder="Artista" value={draft.artist} onChange={(e) => setDraft({ ...draft, artist: e.target.value })} />
          <Field placeholder="Álbum" value={draft.album} onChange={(e) => setDraft({ ...draft, album: e.target.value })} />
          <div className="flex gap-2">
            <Field
              type="number"
              min={1}
              className="w-20"
              value={draft.minutes}
              onChange={(e) => setDraft({ ...draft, minutes: e.target.value })}
            />
            <Select value={draft.tag} onChange={(e) => setDraft({ ...draft, tag: e.target.value as TrackTag })}>
              {TAGS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
            <Btn type="submit">Sumar</Btn>
          </div>
        </form>
      </section>
      <aside className="expressive-inv border border-line bg-surface p-4">
        <div className="mb-3 flex gap-2">
          <Field value={listName} placeholder="Nueva lista" onChange={(e) => setListName(e.target.value)} />
          <Btn
            tone="paper"
            onClick={() => {
              if (!listName.trim()) return;
              addPlaylist(listName.trim());
              setListName("");
            }}
          >
            Crear
          </Btn>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          {playlists.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlaylistId(p.id)}
              className={cn(
                "rounded-full px-3 py-2 text-xs",
                playlist?.id === p.id ? "bg-fg text-bg" : "border border-line text-muted",
              )}
            >
              {p.name}
            </button>
          ))}
        </div>
        {playlist && (
          <>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xl font-bold">{playlist.name}</h2>
              <button type="button" className="text-xs text-muted" onClick={() => removePlaylist(playlist.id)}>
                Eliminar
              </button>
            </div>
            <ol className="flex flex-col gap-2">
              {playlist.trackIds.map((id, i) => {
                const t = tracks.find((tr) => tr.id === id);
                if (!t) return null;
                return (
                  <li key={id} className="flex items-center gap-2 rounded-2xl bg-bg px-2 py-2">
                    <span className="w-5 text-xs text-muted tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {t.title}
                      <span className="text-muted"> · {t.artist}</span>
                    </span>
                    <button type="button" aria-label="Subir" onClick={() => movePlaylistTrack(playlist.id, id, -1)}>
                      <ArrowUp className="size-4" />
                    </button>
                    <button type="button" aria-label="Bajar" onClick={() => movePlaylistTrack(playlist.id, id, 1)}>
                      <ArrowDown className="size-4" />
                    </button>
                  </li>
                );
              })}
              {playlist.trackIds.length === 0 && <li className="text-sm text-muted">Lista vacía. Añade temas desde la biblioteca.</li>}
            </ol>
          </>
        )}
      </aside>
    </div>
  );
}

function compare(a: Track, b: Track, sort: string) {
  if (sort === "title") return a.title.localeCompare(b.title);
  if (sort === "album") return a.album.localeCompare(b.album) || a.title.localeCompare(b.title);
  if (sort === "minutes") return a.minutes - b.minutes;
  if (sort === "tag") return a.tag.localeCompare(b.tag) || a.artist.localeCompare(b.artist);
  return a.artist.localeCompare(b.artist) || a.album.localeCompare(b.album) || a.title.localeCompare(b.title);
}

function Detox() {
  const rows = useNota((s) => s.detox);
  const goal = useNota((s) => s.detoxGoal);
  const setDetoxGoal = useNota((s) => s.setDetoxGoal);
  const upsertDetox = useNota((s) => s.upsertDetox);
  const today = dayKey(new Date());
  const day = rows.find((r) => r.date === today);
  const [screen, setScreen] = useState(day?.screenMin ?? 0);
  const [social, setSocial] = useState(day?.socialMin ?? 0);
  const [shorts, setShorts] = useState(day?.shortsMin ?? 0);
  const [offline, setOffline] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!offline) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [offline]);

  const save = (patch: Partial<NonNullable<typeof day>>) => {
    upsertDetox(today, { ...patch, logged: true });
  };

  const logged = rows.filter((r) => r.logged).sort((a, b) => b.date.localeCompare(a.date));
  let streak = 0;
  for (const row of logged) {
    if (row.screenMin <= goal && row.date <= today) streak += 1;
    else break;
  }
  const candles = candlesFromDaily(detoxDaily(rows));
  const ratio = Math.min(1, (screen || 0) / Math.max(1, goal));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="expressive border border-line bg-surface p-5">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs tracking-widest text-muted uppercase">Pantalla hoy</p>
            <p className="font-display text-6xl font-extrabold tabular-nums">
              {screen}
              <span className="text-2xl text-muted">/{goal}</span>
            </p>
          </div>
          <p className="text-sm text-muted">{streak} días dentro del tope</p>
        </div>
        <div className="mb-5 h-3 overflow-hidden rounded-full bg-bg">
          <div className={cn("h-full rounded-full", ratio > 1 ? "bg-primary" : "bg-fg")} style={{ width: `${ratio * 100}%` }} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Labeled label={`Minutos de pantalla · ${screen}`}>
            <input
              type="range"
              min={0}
              max={600}
              value={screen}
              onChange={(e) => {
                const n = Number(e.target.value);
                setScreen(n);
                save({ screenMin: n });
              }}
              className="w-full"
            />
          </Labeled>
          <Labeled label="Tope diario">
            <Field
              type="number"
              min={30}
              value={goal}
              onChange={(e) => setDetoxGoal(Math.max(30, Number(e.target.value) || 180))}
            />
          </Labeled>
          <Labeled label="Redes">
            <Field
              type="number"
              min={0}
              value={social}
              onChange={(e) => {
                const n = Number(e.target.value) || 0;
                setSocial(n);
                save({ socialMin: n });
              }}
            />
          </Labeled>
          <Labeled label="Shorts">
            <Field
              type="number"
              min={0}
              value={shorts}
              onChange={(e) => {
                const n = Number(e.target.value) || 0;
                setShorts(n);
                save({ shortsMin: n });
              }}
            />
          </Labeled>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => save({ morningFree: !(day?.morningFree ?? false) })}
            className={cn(
              "h-11 rounded-full px-4 text-sm",
              day?.morningFree ? "bg-fg text-bg" : "border border-line text-muted",
            )}
          >
            Mañana sin teléfono
          </button>
          <button
            type="button"
            onClick={() => save({ noBedPhone: !(day?.noBedPhone ?? false) })}
            className={cn(
              "h-11 rounded-full px-4 text-sm",
              day?.noBedPhone ? "bg-fg text-bg" : "border border-line text-muted",
            )}
          >
            Sin teléfono en la cama
          </button>
        </div>
        <div className="mt-6">
          <h2 className="mb-1 text-2xl font-bold">Velas de pantalla</h2>
          <p className="mb-3 text-sm text-muted">Cada vela agrupa una semana de minutos frente a la pantalla.</p>
          <CandleChart data={candles} unit=" min" />
        </div>
      </section>
      <aside className="expressive-inv flex flex-col justify-between bg-primary p-5 text-primary-fg">
        <div>
          <p className="text-xs tracking-widest uppercase">Bloque sin pantalla</p>
          <p className="mt-4 font-display text-6xl font-extrabold tabular-nums">
            {String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}
          </p>
          <p className="mt-2 text-sm">Deja el teléfono en otra habitación. El contador solo corre mientras estás fuera.</p>
        </div>
        <Btn
          tone="paper"
          onClick={() => {
            if (offline) {
              const add = Math.round(seconds / 60);
              save({ offlineMin: (day?.offlineMin ?? 0) + add });
              setSeconds(0);
            }
            setOffline((v) => !v);
          }}
        >
          {offline ? "Terminé el bloque" : "Empiezo el silencio"}
        </Btn>
      </aside>
    </div>
  );
}
