import { create } from "zustand";
import { persist } from "zustand/middleware";
import { uid } from "@/lib/dates";
import { createSeed } from "@/lib/seed";
import type {
  CalEvent,
  CubeSession,
  DetoxDay,
  DrawLog,
  Habit,
  NotaData,
  Playlist,
  PomoLog,
  Puzzle,
  ScheduleBlock,
  Solve,
  Task,
  Track,
} from "@/lib/types";

type Actions = {
  addEvent: (event: Omit<CalEvent, "id">) => void;
  updateEvent: (id: string, patch: Partial<CalEvent>) => void;
  removeEvent: (id: string) => void;
  addBlock: (block: Omit<ScheduleBlock, "id">) => void;
  removeBlock: (id: string) => void;
  addTask: (task: Omit<Task, "id" | "done"> & { done?: boolean }) => void;
  toggleTask: (id: string) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
  addHabit: (habit: Omit<Habit, "id" | "logs">) => void;
  removeHabit: (id: string) => void;
  toggleHabit: (id: string, date: string) => void;
  setActiveSession: (id: string) => void;
  addSession: (name: string, puzzle: Puzzle) => void;
  renameSession: (id: string, name: string) => void;
  removeSession: (id: string) => void;
  addSolve: (solve: Omit<Solve, "id">) => string;
  updateSolve: (id: string, patch: Partial<Solve>) => void;
  removeSolve: (id: string) => void;
  setInspection: (on: boolean) => void;
  toggleAlg: (id: string) => void;
  addDraw: (log: Omit<DrawLog, "id">) => void;
  removeDraw: (id: string) => void;
  addPomo: (log: Omit<PomoLog, "id">) => void;
  setPomoSettings: (patch: Partial<NotaData["pomoSettings"]>) => void;
  addTrack: (track: Omit<Track, "id">) => void;
  removeTrack: (id: string) => void;
  addPlaylist: (name: string) => void;
  removePlaylist: (id: string) => void;
  togglePlaylistTrack: (playlistId: string, trackId: string) => void;
  movePlaylistTrack: (playlistId: string, trackId: string, dir: -1 | 1) => void;
  upsertDetox: (date: string, patch: Partial<DetoxDay>) => void;
  setDetoxGoal: (minutes: number) => void;
  resetDemo: () => void;
};

export type NotaStore = NotaData & Actions;

function detoxBase(date: string): DetoxDay {
  return {
    date,
    screenMin: 0,
    offlineMin: 0,
    socialMin: 0,
    shortsMin: 0,
    morningFree: false,
    noBedPhone: false,
    logged: false,
  };
}

export const useNota = create<NotaStore>()(
  persist(
    (set) => ({
      ...createSeed(),
      addEvent: (event) => set((s) => ({ events: [...s.events, { ...event, id: uid() }] })),
      updateEvent: (id, patch) =>
        set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      removeEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
      addBlock: (block) => set((s) => ({ blocks: [...s.blocks, { ...block, id: uid() }] })),
      removeBlock: (id) => set((s) => ({ blocks: s.blocks.filter((b) => b.id !== id) })),
      addTask: (task) =>
        set((s) => ({ tasks: [{ ...task, id: uid(), done: task.done ?? false }, ...s.tasks] })),
      toggleTask: (id) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      updateTask: (id, patch) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      addHabit: (habit) => set((s) => ({ habits: [...s.habits, { ...habit, id: uid(), logs: {} }] })),
      removeHabit: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),
      toggleHabit: (id, date) =>
        set((s) => ({
          habits: s.habits.map((h) =>
            h.id === id ? { ...h, logs: { ...h.logs, [date]: !h.logs[date] } } : h,
          ),
        })),
      setActiveSession: (id) => set({ activeSessionId: id }),
      addSession: (name, puzzle) => {
        const session: CubeSession = { id: uid(), name, puzzle, createdAt: new Date().toISOString() };
        set((s) => ({ sessions: [...s.sessions, session], activeSessionId: session.id }));
      },
      renameSession: (id, name) =>
        set((s) => ({ sessions: s.sessions.map((ses) => (ses.id === id ? { ...ses, name } : ses)) })),
      removeSession: (id) =>
        set((s) => {
          const sessions = s.sessions.filter((ses) => ses.id !== id);
          const next = sessions[0];
          if (!next) return {};
          return {
            sessions,
            activeSessionId: s.activeSessionId === id ? next.id : s.activeSessionId,
            solves: s.solves.filter((sv) => sv.sessionId !== id),
          };
        }),
      addSolve: (solve) => {
        const id = uid();
        set((s) => ({ solves: [...s.solves, { ...solve, id }] }));
        return id;
      },
      updateSolve: (id, patch) =>
        set((s) => ({ solves: s.solves.map((sv) => (sv.id === id ? { ...sv, ...patch } : sv)) })),
      removeSolve: (id) => set((s) => ({ solves: s.solves.filter((sv) => sv.id !== id) })),
      setInspection: (on) => set({ inspection: on }),
      toggleAlg: (id) =>
        set((s) => ({
          knownAlgs: s.knownAlgs.includes(id) ? s.knownAlgs.filter((a) => a !== id) : [...s.knownAlgs, id],
        })),
      addDraw: (log) => set((s) => ({ drawLogs: [{ ...log, id: uid() }, ...s.drawLogs].slice(0, 16) })),
      removeDraw: (id) => set((s) => ({ drawLogs: s.drawLogs.filter((d) => d.id !== id) })),
      addPomo: (log) => set((s) => ({ pomos: [...s.pomos, { ...log, id: uid() }] })),
      setPomoSettings: (patch) => set((s) => ({ pomoSettings: { ...s.pomoSettings, ...patch } })),
      addTrack: (track) => set((s) => ({ tracks: [...s.tracks, { ...track, id: uid() }] })),
      removeTrack: (id) =>
        set((s) => ({
          tracks: s.tracks.filter((t) => t.id !== id),
          playlists: s.playlists.map((p) => ({ ...p, trackIds: p.trackIds.filter((tid) => tid !== id) })),
        })),
      addPlaylist: (name) =>
        set((s) => ({ playlists: [...s.playlists, { id: uid(), name, trackIds: [] } satisfies Playlist] })),
      removePlaylist: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
      togglePlaylistTrack: (playlistId, trackId) =>
        set((s) => ({
          playlists: s.playlists.map((p) => {
            if (p.id !== playlistId) return p;
            const has = p.trackIds.includes(trackId);
            return {
              ...p,
              trackIds: has ? p.trackIds.filter((id) => id !== trackId) : [...p.trackIds, trackId],
            };
          }),
        })),
      movePlaylistTrack: (playlistId, trackId, dir) =>
        set((s) => ({
          playlists: s.playlists.map((p) => {
            if (p.id !== playlistId) return p;
            const i = p.trackIds.indexOf(trackId);
            const j = i + dir;
            if (i < 0 || j < 0 || j >= p.trackIds.length) return p;
            const trackIds = [...p.trackIds];
            const [item] = trackIds.splice(i, 1);
            trackIds.splice(j, 0, item);
            return { ...p, trackIds };
          }),
        })),
      upsertDetox: (date, patch) =>
        set((s) => {
          const current = s.detox.find((d) => d.date === date) ?? detoxBase(date);
          const next = { ...current, ...patch, date };
          const rest = s.detox.filter((d) => d.date !== date);
          return { detox: [...rest, next] };
        }),
      setDetoxGoal: (minutes) => set({ detoxGoal: minutes }),
      resetDemo: () => set(createSeed()),
    }),
    { name: "nota-os-v1", skipHydration: true },
  ),
);
