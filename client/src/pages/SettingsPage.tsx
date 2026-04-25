import { useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAudioPreferences } from "../audio/AudioPreferencesContext";
import { useAuth } from "../auth/AuthContext";
import { useGameSettings } from "../settings/SettingsContext";
import {
  CONTROL_ACTION_LABELS,
  CPU_DIFFICULTY_LABELS,
  CPU_DIFFICULTY_ORDER,
  type ControlPreset,
} from "../settings/types";

const SOLO_ACTIONS: (keyof ControlPreset)[] = [
  "moveLeft",
  "moveRight",
  "softDrop",
  "rotate",
  "hardDrop",
  "hold",
  "pause",
];

const DUEL_ACTIONS: (keyof ControlPreset)[] = [
  "moveLeft",
  "moveRight",
  "softDrop",
  "rotate",
  "hardDrop",
  "hold",
];

function KeyChipsEditor({
  codes,
  onChange,
}: {
  codes: string[];
  onChange: (next: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="key-chips-editor">
      <div className="key-chips">
        {codes.length === 0 ? (
          <span className="muted key-chips__empty">No keys</span>
        ) : (
          codes.map((c) => (
            <button
              type="button"
              key={c}
              className="key-chip"
              onClick={() => onChange(codes.filter((x) => x !== c))}
              title="Remove this key"
            >
              <kbd>{c}</kbd>
            </button>
          ))
        )}
      </div>
      <input
        ref={inputRef}
        className="key-capture-input"
        aria-label="Press a key to add"
        onKeyDown={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (ev.code === "Escape") {
            inputRef.current?.blur();
            return;
          }
          if (codes.includes(ev.code)) {
            inputRef.current?.blur();
            return;
          }
          onChange([...codes, ev.code]);
          inputRef.current?.blur();
        }}
      />
      <button type="button" className="btn btn--ghost btn--xs" onClick={() => inputRef.current?.focus()}>
        Add key…
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { user, ready } = useAuth();
  const { prefs, setSfxEnabled, setMusicEnabled } = useAudioPreferences();
  const { settings, setCpuDifficulty, setActionKeys, resetPreset, resetAll } = useGameSettings();
  const [layoutTab, setLayoutTab] = useState<"solo" | "player1" | "player2">("solo");

  if (!ready) {
    return (
      <div className="page page--center">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const preset =
    layoutTab === "solo" ? settings.solo : layoutTab === "player1" ? settings.player1 : settings.player2;
  const actions = layoutTab === "solo" ? SOLO_ACTIONS : DUEL_ACTIONS;

  const cpuOptions = CPU_DIFFICULTY_ORDER;

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">Options</p>
          <h1 className="title">Settings</h1>
        </div>
        <Link className="btn btn--ghost" to="/">
          ← Menu
        </Link>
      </header>

      <section className="card settings-section">
        <h2 className="settings-section__title">Sound</h2>
        <p className="muted settings-section__hint">
          Effects play on clears (including a special fanfare on a Tetris), locks, rotates, hold, and game over.
          Background music is an original chiptune loop — not the licensed Tetris soundtrack — so it can ship with
          the game safely. Music stops when a round ends and resumes after you restart or start a new match.
        </p>
        <div className="audio-toggles">
          <label className="audio-toggle">
            <input
              type="checkbox"
              checked={prefs.sfxEnabled}
              onChange={(e) => setSfxEnabled(e.target.checked)}
            />
            <span>Sound effects</span>
          </label>
          <label className="audio-toggle">
            <input
              type="checkbox"
              checked={prefs.musicEnabled}
              onChange={(e) => setMusicEnabled(e.target.checked)}
            />
            <span>Background music (during play)</span>
          </label>
        </div>
      </section>

      <section className="card settings-section">
        <h2 className="settings-section__title">CPU difficulty</h2>
        <p className="muted settings-section__hint">Used in <strong>Vs CPU</strong> for bot speed and stacking.</p>
        <div className="cpu-diff-grid" role="radiogroup" aria-label="CPU difficulty">
          {cpuOptions.map((d) => (
            <label key={d} className="cpu-diff-option">
              <input
                type="radio"
                name="cpu-difficulty"
                checked={settings.cpuDifficulty === d}
                onChange={() => setCpuDifficulty(d)}
              />
              <span className="cpu-diff-option__body">
                <span className="cpu-diff-option__label">{d.charAt(0).toUpperCase() + d.slice(1)}</span>
                <span className="cpu-diff-option__desc muted">{CPU_DIFFICULTY_LABELS[d]}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="card settings-section">
        <h2 className="settings-section__title">Keyboard layout</h2>
        <p className="muted settings-section__hint">
          Uses browser key codes (shown as printed). Add several keys for one action if you want alternates
          (for example two rotate keys). Match / versus pause stays on <kbd>Esc</kbd>.
        </p>

        <div className="layout-tabs" role="tablist" aria-label="Control preset">
          {(
            [
              ["solo", "Solo marathon"],
              ["player1", "Player 1 (WASD side)"],
              ["player2", "Player 2 (arrows side)"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={layoutTab === id}
              className={`layout-tab${layoutTab === id ? " layout-tab--active" : ""}`}
              onClick={() => setLayoutTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <table className="bindings-table">
          <thead>
            <tr>
              <th scope="col">Action</th>
              <th scope="col">Keys</th>
            </tr>
          </thead>
          <tbody>
            {actions.map((action) => (
              <tr key={action}>
                <td>{CONTROL_ACTION_LABELS[action]}</td>
                <td>
                  <KeyChipsEditor
                    codes={preset[action] ? [...preset[action]] : []}
                    onChange={(next) => setActionKeys(layoutTab, action, next)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="settings-actions">
          <button type="button" className="btn btn--ghost" onClick={() => resetPreset(layoutTab)}>
            Reset {layoutTab === "solo" ? "solo" : layoutTab === "player1" ? "player 1" : "player 2"} to defaults
          </button>
          <button type="button" className="btn btn--ghost" onClick={resetAll}>
            Reset everything
          </button>
        </div>
      </section>
    </div>
  );
}
