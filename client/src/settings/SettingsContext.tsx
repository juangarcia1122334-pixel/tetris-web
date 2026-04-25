import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { clonePreset, cloneSettings, loadGameSettings, saveGameSettings } from "./storage";
import {
  DEFAULT_GAME_SETTINGS,
  DEFAULT_PLAYER1,
  DEFAULT_PLAYER2,
  DEFAULT_SOLO,
  type ControlPreset,
  type CpuDifficulty,
  type GameSettingsV1,
} from "./types";

type SettingsContextValue = {
  settings: GameSettingsV1;
  setCpuDifficulty: (d: CpuDifficulty) => void;
  setPreset: (which: "solo" | "player1" | "player2", preset: ControlPreset) => void;
  setActionKeys: (
    which: "solo" | "player1" | "player2",
    action: keyof ControlPreset,
    codes: string[]
  ) => void;
  resetPreset: (which: "solo" | "player1" | "player2") => void;
  resetAll: () => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<GameSettingsV1>(() => loadGameSettings());

  const persist = useCallback((updater: (prev: GameSettingsV1) => GameSettingsV1) => {
    setSettings((prev) => {
      const next = cloneSettings(updater(prev));
      saveGameSettings(next);
      return next;
    });
  }, []);

  const setCpuDifficulty = useCallback(
    (cpuDifficulty: CpuDifficulty) => {
      persist((prev) => ({ ...prev, cpuDifficulty }));
    },
    [persist]
  );

  const setPreset = useCallback(
    (which: "solo" | "player1" | "player2", preset: ControlPreset) => {
      persist((prev) => ({ ...prev, [which]: clonePreset(preset) }));
    },
    [persist]
  );

  const setActionKeys = useCallback(
    (which: "solo" | "player1" | "player2", action: keyof ControlPreset, codes: string[]) => {
      persist((prev) => ({
        ...prev,
        [which]: { ...prev[which], [action]: [...codes] },
      }));
    },
    [persist]
  );

  const resetPreset = useCallback(
    (which: "solo" | "player1" | "player2") => {
      const fallback =
        which === "solo" ? DEFAULT_SOLO : which === "player1" ? DEFAULT_PLAYER1 : DEFAULT_PLAYER2;
      persist((prev) => ({ ...prev, [which]: clonePreset(fallback) }));
    },
    [persist]
  );

  const resetAll = useCallback(() => {
    persist(() => cloneSettings(DEFAULT_GAME_SETTINGS));
  }, [persist]);

  const value = useMemo(
    () => ({
      settings,
      setCpuDifficulty,
      setPreset,
      setActionKeys,
      resetPreset,
      resetAll,
    }),
    [settings, setCpuDifficulty, setPreset, setActionKeys, resetPreset, resetAll]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useGameSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useGameSettings must be used within SettingsProvider");
  }
  return ctx;
}
