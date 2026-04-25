/** Vs CPU only. `beginner` is slowest/weakest; `expert` is fastest/strongest. */
export type CpuDifficulty = "beginner" | "easy" | "normal" | "hard" | "expert";

/** Physical key codes (`KeyboardEvent.code`), e.g. `KeyA`, `ArrowLeft`. */
export type ControlPreset = {
  moveLeft: string[];
  moveRight: string[];
  softDrop: string[];
  rotate: string[];
  hardDrop: string[];
  hold: string[];
  /** Solo only; ignored for versus schemes. */
  pause?: string[];
};

export type GameSettingsV1 = {
  version: 1;
  cpuDifficulty: CpuDifficulty;
  solo: ControlPreset;
  player1: ControlPreset;
  player2: ControlPreset;
};

export const DEFAULT_SOLO: ControlPreset = {
  moveLeft: ["ArrowLeft"],
  moveRight: ["ArrowRight"],
  softDrop: ["ArrowDown"],
  rotate: ["ArrowUp", "KeyX"],
  hardDrop: ["Space"],
  hold: ["KeyC", "KeyH"],
  pause: ["KeyP"],
};

export const DEFAULT_PLAYER1: ControlPreset = {
  moveLeft: ["KeyA"],
  moveRight: ["KeyD"],
  softDrop: ["KeyS"],
  rotate: ["KeyW", "KeyQ"],
  hardDrop: ["ShiftLeft"],
  hold: ["KeyE"],
};

export const DEFAULT_PLAYER2: ControlPreset = {
  moveLeft: ["ArrowLeft"],
  moveRight: ["ArrowRight"],
  softDrop: ["ArrowDown"],
  rotate: ["ArrowUp"],
  hardDrop: ["Enter", "ShiftRight"],
  hold: ["KeyL"],
};

export const DEFAULT_GAME_SETTINGS: GameSettingsV1 = {
  version: 1,
  cpuDifficulty: "easy",
  solo: DEFAULT_SOLO,
  player1: DEFAULT_PLAYER1,
  player2: DEFAULT_PLAYER2,
};

export const CONTROL_ACTION_LABELS: Record<keyof ControlPreset, string> = {
  moveLeft: "Move left",
  moveRight: "Move right",
  softDrop: "Soft drop",
  rotate: "Rotate",
  hardDrop: "Hard drop",
  hold: "Hold",
  pause: "Pause",
};

export const CPU_DIFFICULTY_ORDER: CpuDifficulty[] = [
  "beginner",
  "easy",
  "normal",
  "hard",
  "expert",
];

export const CPU_DIFFICULTY_LABELS: Record<CpuDifficulty, string> = {
  beginner: "Beginner — very slow, makes lots of mistakes",
  easy: "Easy — relaxed speed, forgiving stacking",
  normal: "Normal — balanced challenge",
  hard: "Hard — quicker moves, solid placements",
  expert: "Expert — strongest bot at the fastest supported pace",
};
