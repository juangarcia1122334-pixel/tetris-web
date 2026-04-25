const STORAGE_KEY = "neon-tetris-audio-v1";

export type AudioPrefs = {
  sfxEnabled: boolean;
  musicEnabled: boolean;
};

const DEFAULTS: AudioPrefs = {
  sfxEnabled: true,
  musicEnabled: true,
};

export function loadAudioPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const o = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      sfxEnabled: typeof o.sfxEnabled === "boolean" ? o.sfxEnabled : DEFAULTS.sfxEnabled,
      musicEnabled: typeof o.musicEnabled === "boolean" ? o.musicEnabled : DEFAULTS.musicEnabled,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveAudioPrefs(p: AudioPrefs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
