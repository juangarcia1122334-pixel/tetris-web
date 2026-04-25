import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loadAudioPrefs, saveAudioPrefs, type AudioPrefs } from "./audioPrefs";
import { gameAudio } from "./gameAudio";

type AudioPreferencesContextValue = {
  prefs: AudioPrefs;
  setSfxEnabled: (v: boolean) => void;
  setMusicEnabled: (v: boolean) => void;
};

const AudioPreferencesContext = createContext<AudioPreferencesContextValue | null>(null);

export function AudioPreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AudioPrefs>(() => loadAudioPrefs());

  const setSfxEnabled = useCallback((sfxEnabled: boolean) => {
    setPrefs((prev) => {
      const next = { ...prev, sfxEnabled };
      saveAudioPrefs(next);
      return next;
    });
  }, []);

  const setMusicEnabled = useCallback((musicEnabled: boolean) => {
    setPrefs((prev) => {
      const next = { ...prev, musicEnabled };
      saveAudioPrefs(next);
      if (!musicEnabled) gameAudio.stopBgm();
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      prefs,
      setSfxEnabled,
      setMusicEnabled,
    }),
    [prefs, setSfxEnabled, setMusicEnabled]
  );

  return (
    <AudioPreferencesContext.Provider value={value}>{children}</AudioPreferencesContext.Provider>
  );
}

export function useAudioPreferences() {
  const ctx = useContext(AudioPreferencesContext);
  if (!ctx) {
    throw new Error("useAudioPreferences must be used within AudioPreferencesProvider");
  }
  return ctx;
}
