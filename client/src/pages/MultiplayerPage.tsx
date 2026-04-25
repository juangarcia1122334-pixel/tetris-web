import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { usePlayfieldBgm } from "../audio/usePlayfieldBgm";
import { useAuth } from "../auth/AuthContext";
import { useGameSettings } from "../settings/SettingsContext";
import { TetrisBoard } from "../game/TetrisBoard";
import { TetrisBonusFloat } from "../game/TetrisBonusFloat";
import { HoldPreview, NextPiecePreview } from "../game/NextPiecePreview";
import { useTetrisGame } from "../game/useTetrisGame";

/**
 * Local “Tetris 99–style” duel: one keyboard, two wells, garbage attacks.
 * (Superpowers-style scope: ship understandable versus rules without a server.)
 */
export function MultiplayerPage() {
  const { user, ready } = useAuth();
  const { settings } = useGameSettings();
  const [battlePaused, setBattlePaused] = useState(false);

  const p1Incoming = useRef(0);
  const p2Incoming = useRef(0);

  const versus1 = useMemo(
    () => ({
      incomingGarbage: p1Incoming,
      onSendGarbage: (n: number) => {
        p2Incoming.current += n;
      },
    }),
    []
  );

  const versus2 = useMemo(
    () => ({
      incomingGarbage: p2Incoming,
      onSendGarbage: (n: number) => {
        p1Incoming.current += n;
      },
    }),
    []
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Escape") {
        e.preventDefault();
        setBattlePaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const enabled = !!user && ready;

  const p1 = useTetrisGame({
    enabled,
    controlScheme: "player1",
    versus: versus1,
    battlePaused,
    keyBindings: settings.player1,
  });

  const p2 = useTetrisGame({
    enabled,
    controlScheme: "player2",
    versus: versus2,
    battlePaused,
    keyBindings: settings.player2,
  });

  const resetBattle = () => {
    p1.reset();
    p2.reset();
    setBattlePaused(false);
  };

  const p1Lost = p1.gameOver;
  const p2Lost = p2.gameOver;
  const winner =
    p1Lost && !p2Lost ? "Player 2" : p2Lost && !p1Lost ? "Player 1" : p1Lost && p2Lost ? "Draw" : null;

  usePlayfieldBgm(!ready || !user || !!winner);

  useEffect(() => {
    if (winner) setBattlePaused(true);
  }, [winner]);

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

  return (
    <div className="page page--game">
      <header className="gamebar">
        <div className="gamebar__back">
          <Link className="link-back" to="/">
            ← Menu
          </Link>
          <Link className="link-back link-back--muted" to="/settings">
            Settings
          </Link>
        </div>
        <h1 className="gamebar__title">Local battle (Tetris 99–style)</h1>
        <div className="gamebar__actions">
          <button type="button" className="btn btn--ghost" onClick={resetBattle}>
            Reset both
          </button>
        </div>
      </header>

      <section className="card battle-rules">
        <h2 className="battle-rules__title">Versus rules (simplified Tetris 99)</h2>
        <ul className="battle-rules__list">
          <li>
            <strong>Garbage:</strong> Doubles / Triples / Tetrises send incomplete rows to your opponent
            (gray blocks, one random hole per row).
          </li>
          <li>
            <strong>Combos:</strong> Consecutive locks that clear lines add extra garbage (chain bonus).
          </li>
          <li>
            <strong>Back-to-back:</strong> Two Tetrises in a row sends +1 extra garbage line.
          </li>
          <li>
            <strong>Defense:</strong> Each line you clear removes one incoming garbage line before the
            rest lands.
          </li>
          <li>
            <strong>Targeting:</strong> With two players, all attacks hit the other well (like a fixed
            target badge).
          </li>
        </ul>
        <p className="muted battle-rules__controls">
          Controls follow your <Link to="/settings">Settings</Link> keyboard layout (defaults: P1 WASD +{" "}
          <kbd>E</kbd> hold, P2 arrows + <kbd>L</kbd> hold). <kbd>Esc</kbd> pauses both wells.
        </p>
      </section>

      {battlePaused && !winner ? (
        <div className="battle-pause-banner">Paused — press Esc to resume</div>
      ) : null}

      {winner ? (
        <div className="battle-winner-banner">
          {winner === "Draw" ? "Double KO!" : `${winner} wins!`}
          <button type="button" className="btn btn--primary battle-winner-banner__btn" onClick={resetBattle}>
            Play again
          </button>
        </div>
      ) : null}

      <div className="battle-grid">
        <div className="battle-panel">
          <h3 className="battle-panel__heading">Player 1</h3>
          <div className="battle-panel__hud">
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Score</span>
              <span className="hud__value hud__value--sm">{p1.score.toLocaleString()}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Lines</span>
              <span className="hud__value hud__value--sm">{p1.lines}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Lv</span>
              <span className="hud__value hud__value--sm">{p1.level}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Sent</span>
              <span className="hud__value hud__value--sm">{p1.garbageSent}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Tetris</span>
              <span className="hud__value hud__value--sm">{p1.tetrisStreak}</span>
            </div>
          </div>
          <div className="battle-panel__previews">
            <div className="battle-panel__preview-col">
              <span className="hud__label">Hold</span>
              <HoldPreview type={p1.holdType} />
              <button
                type="button"
                className="btn btn--ghost btn--xs battle-panel__hold-btn"
                onClick={() => p1.swapHold()}
                disabled={p1Lost}
              >
                Hold
              </button>
            </div>
            <div className="battle-panel__preview-col">
              <span className="hud__label">Next</span>
              <NextPiecePreview type={p1.nextType} />
            </div>
          </div>
          <div className="board-wrap board-wrap--battle">
            <TetrisBoard
              board={p1.board}
              current={p1.current}
              flashRows={p1.flashRows}
              flashMode={p1.flashMode}
            />
            {p1.tetrisBonus ? (
              <TetrisBonusFloat
                key={p1.tetrisBonus.id}
                payload={p1.tetrisBonus}
                onDone={p1.dismissTetrisBonus}
              />
            ) : null}
            {p1Lost && !p2Lost ? (
              <div className="overlay overlay--major">
                <p className="overlay__title">Topped out</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="battle-panel">
          <h3 className="battle-panel__heading">Player 2</h3>
          <div className="battle-panel__hud">
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Score</span>
              <span className="hud__value hud__value--sm">{p2.score.toLocaleString()}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Lines</span>
              <span className="hud__value hud__value--sm">{p2.lines}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Lv</span>
              <span className="hud__value hud__value--sm">{p2.level}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Sent</span>
              <span className="hud__value hud__value--sm">{p2.garbageSent}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Tetris</span>
              <span className="hud__value hud__value--sm">{p2.tetrisStreak}</span>
            </div>
          </div>
          <div className="battle-panel__previews">
            <div className="battle-panel__preview-col">
              <span className="hud__label">Hold</span>
              <HoldPreview type={p2.holdType} />
              <button
                type="button"
                className="btn btn--ghost btn--xs battle-panel__hold-btn"
                onClick={() => p2.swapHold()}
                disabled={p2Lost}
              >
                Hold
              </button>
            </div>
            <div className="battle-panel__preview-col">
              <span className="hud__label">Next</span>
              <NextPiecePreview type={p2.nextType} />
            </div>
          </div>
          <div className="board-wrap board-wrap--battle">
            <TetrisBoard
              board={p2.board}
              current={p2.current}
              flashRows={p2.flashRows}
              flashMode={p2.flashMode}
            />
            {p2.tetrisBonus ? (
              <TetrisBonusFloat
                key={p2.tetrisBonus.id}
                payload={p2.tetrisBonus}
                onDone={p2.dismissTetrisBonus}
              />
            ) : null}
            {p2Lost && !p1Lost ? (
              <div className="overlay overlay--major">
                <p className="overlay__title">Topped out</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
