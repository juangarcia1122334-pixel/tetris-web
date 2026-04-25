import {
  CPU_DIFFICULTY_ORDER,
  DEFAULT_GAME_SETTINGS,
  type ControlPreset,
  type CpuDifficulty,
  type GameSettingsV1,
} from "./types";

const STORAGE_KEY = "neon-tetris-settings-v1";

export function clonePreset(p: ControlPreset): ControlPreset {
  return {
    moveLeft: [...p.moveLeft],
    moveRight: [...p.moveRight],
    softDrop: [...p.softDrop],
    rotate: [...p.rotate],
    hardDrop: [...p.hardDrop],
    hold: [...p.hold],
    pause: p.pause ? [...p.pause] : undefined,
  };
}

function normalizePreset(raw: unknown, fallback: ControlPreset): ControlPreset {
  if (!raw || typeof raw !== "object") return clonePreset(fallback);
  const o = raw as Record<string, unknown>;
  const arr = (k: string, fb: string[]) =>
    Array.isArray(o[k]) && o[k].every((x) => typeof x === "string")
      ? [...(o[k] as string[])]
      : [...fb];
  const pauseRaw = o.pause;
  const pause =
    Array.isArray(pauseRaw) && pauseRaw.every((x) => typeof x === "string")
      ? [...pauseRaw]
      : fallback.pause
        ? [...fallback.pause]
        : undefined;
  return {
    moveLeft: arr("moveLeft", fallback.moveLeft),
    moveRight: arr("moveRight", fallback.moveRight),
    softDrop: arr("softDrop", fallback.softDrop),
    rotate: arr("rotate", fallback.rotate),
    hardDrop: arr("hardDrop", fallback.hardDrop),
    hold: arr("hold", fallback.hold),
    pause,
  };
}

export function loadGameSettings(): GameSettingsV1 {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneSettings(DEFAULT_GAME_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<GameSettingsV1>;
    const rawDiff = parsed.cpuDifficulty;
    const cpuDifficulty: CpuDifficulty = CPU_DIFFICULTY_ORDER.includes(rawDiff as CpuDifficulty)
      ? (rawDiff as CpuDifficulty)
      : DEFAULT_GAME_SETTINGS.cpuDifficulty;
    return {
      version: 1,
      cpuDifficulty,
      solo: normalizePreset(parsed.solo, DEFAULT_GAME_SETTINGS.solo),
      player1: normalizePreset(parsed.player1, DEFAULT_GAME_SETTINGS.player1),
      player2: normalizePreset(parsed.player2, DEFAULT_GAME_SETTINGS.player2),
    };
  } catch {
    return cloneSettings(DEFAULT_GAME_SETTINGS);
  }
}

export function saveGameSettings(settings: GameSettingsV1): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* ignore quota / private mode */
  }
}

export function cloneSettings(s: GameSettingsV1): GameSettingsV1 {
  return {
    version: 1,
    cpuDifficulty: s.cpuDifficulty,
    solo: clonePreset(s.solo),
    player1: clonePreset(s.player1),
    player2: clonePreset(s.player2),
  };
}
