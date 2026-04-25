import { useEffect } from "react";
import { gameAudio } from "./gameAudio";
import { useAudioPreferences } from "./AudioPreferencesContext";

/**
 * Starts retro BGM while a match is in progress; stops when the round ends (solo game over or versus winner).
 * When the player restarts, BGM starts again.
 */
export function usePlayfieldBgm(matchEnded: boolean) {
  const { prefs } = useAudioPreferences();

  useEffect(() => {
    gameAudio.resume();
    if (!prefs.musicEnabled) {
      gameAudio.stopBgm();
      return () => gameAudio.stopBgm();
    }
    if (matchEnded) {
      gameAudio.stopBgm();
    } else {
      gameAudio.startBgm();
    }
    return () => {
      gameAudio.stopBgm();
    };
  }, [prefs.musicEnabled, matchEnded]);
}
