export type Repeat = "none" | "daily" | "weekdays" | "weekly";

export type CalEvent = {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  startTime: string;
  endTime: string;
  repeat: Repeat;
  notes: string;
};

export type ScheduleBlock = {
  id: string;
  title: string;
  day: number;
  startMin: number;
  endMin: number;
};

export type Priority = "alta" | "media" | "baja";

export type Task = {
  id: string;
  title: string;
  done: boolean;
  priority: Priority;
  due: string;
  list: string;
};

export type HabitIcon =
  | "droplets"
  | "box"
  | "pencil"
  | "book"
  | "moon"
  | "phone"
  | "dumbbell"
  | "coffee";

export type Habit = {
  id: string;
  name: string;
  icon: HabitIcon;
  logs: Record<string, boolean>;
};

export type Puzzle =
  | "3x3"
  | "2x2"
  | "4x4"
  | "5x5"
  | "OH"
  | "Pyraminx"
  | "Skewb"
  | "Megaminx"
  | "Square-1"
  | "Clock";

export type Penalty = "ok" | "plus2" | "dnf";

export type Solve = {
  id: string;
  sessionId: string;
  puzzle: Puzzle;
  ms: number;
  penalty: Penalty;
  scramble: string;
  at: string;
  note: string;
};

export type CubeSession = {
  id: string;
  name: string;
  puzzle: Puzzle;
  createdAt: string;
};

export type DrawLog = {
  id: string;
  prompt: string;
  minutes: number;
  at: string;
  thumb: string;
};

export type PomoLog = {
  id: string;
  minutes: number;
  at: string;
  label: string;
};

export type TrackTag = "foco" | "calma" | "energia" | "noche";

export type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  minutes: number;
  tag: TrackTag;
};

export type Playlist = {
  id: string;
  name: string;
  trackIds: string[];
};

export type DetoxDay = {
  date: string;
  screenMin: number;
  offlineMin: number;
  socialMin: number;
  shortsMin: number;
  morningFree: boolean;
  noBedPhone: boolean;
  logged: boolean;
};

export type PomoSettings = {
  focus: number;
  short: number;
  long: number;
  rounds: number;
};

export type NotaData = {
  events: CalEvent[];
  blocks: ScheduleBlock[];
  tasks: Task[];
  habits: Habit[];
  sessions: CubeSession[];
  activeSessionId: string;
  solves: Solve[];
  inspection: boolean;
  knownAlgs: string[];
  drawLogs: DrawLog[];
  pomos: PomoLog[];
  pomoSettings: PomoSettings;
  tracks: Track[];
  playlists: Playlist[];
  detox: DetoxDay[];
  detoxGoal: number;
};
