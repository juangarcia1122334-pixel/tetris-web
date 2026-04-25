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
 * Same garbage rules as local battle, but Player 2 is a simple CPU bot.
 */
export function VsCpuPage() {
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

  const human = useTetrisGame({
    enabled,
    controlScheme: "player1",
    versus: versus1,
    battlePaused,
    keyBindings: settings.player1,
  });

  const cpu = useTetrisGame({
    enabled,
    controlScheme: "player2",
    versus: versus2,
    battlePaused,
    cpu: { enabled: true, difficulty: settings.cpuDifficulty },
  });

  const resetBattle = () => {
    human.reset();
    cpu.reset();
    setBattlePaused(false);
  };

  const humanLost = human.gameOver;
  const cpuLost = cpu.gameOver;
  const winner =
    humanLost && !cpuLost ? "CPU" : cpuLost && !humanLost ? "You" : humanLost && cpuLost ? "Draw" : null;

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
        <h1 className="gamebar__title">You vs CPU</h1>
        <div className="gamebar__actions">
          <button type="button" className="btn btn--ghost" onClick={resetBattle}>
            Reset both
          </button>
        </div>
      </header>

      <section className="card battle-rules">
        <h2 className="battle-rules__title">Versus CPU</h2>
        <p className="muted battle-rules__controls">
          Same garbage rules as local battle. Your keys are the <strong>Player 1</strong> layout in{" "}
          <Link to="/settings">Settings</Link>. CPU difficulty:{" "}
          <strong>
            {settings.cpuDifficulty.charAt(0).toUpperCase() + settings.cpuDifficulty.slice(1)}
          </strong>{" "}
          (change under Settings). <kbd>Esc</kbd> pauses. The bot plays the right well automatically.
        </p>
      </section>

      {battlePaused && !winner ? (
        <div className="battle-pause-banner">Paused — press Esc to resume</div>
      ) : null}

      {winner ? (
        <div className="battle-winner-banner">
          {winner === "Draw"
            ? "Double KO!"
            : winner === "CPU"
              ? "CPU wins!"
              : "You win!"}
          <button type="button" className="btn btn--primary battle-winner-banner__btn" onClick={resetBattle}>
            Play again
          </button>
        </div>
      ) : null}

      <div className="battle-grid">
        <div className="battle-panel">
          <h3 className="battle-panel__heading">You</h3>
          <div className="battle-panel__hud">
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Score</span>
              <span className="hud__value hud__value--sm">{human.score.toLocaleString()}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Lines</span>
              <span className="hud__value hud__value--sm">{human.lines}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Lv</span>
              <span className="hud__value hud__value--sm">{human.level}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Sent</span>
              <span className="hud__value hud__value--sm">{human.garbageSent}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Tetris</span>
              <span className="hud__value hud__value--sm">{human.tetrisStreak}</span>
            </div>
          </div>
          <div className="battle-panel__previews">
            <div className="battle-panel__preview-col">
              <span className="hud__label">Hold</span>
              <HoldPreview type={human.holdType} />
              <button
                type="button"
                className="btn btn--ghost btn--xs battle-panel__hold-btn"
                onClick={() => human.swapHold()}
                disabled={human.gameOver}
              >
                Hold
              </button>
            </div>
            <div className="battle-panel__preview-col">
              <span className="hud__label">Next</span>
              <NextPiecePreview type={human.nextType} />
            </div>
          </div>
          <div className="board-wrap board-wrap--battle">
            <TetrisBoard
              board={human.board}
              current={human.current}
              flashRows={human.flashRows}
              flashMode={human.flashMode}
            />
            {human.tetrisBonus ? (
              <TetrisBonusFloat
                key={human.tetrisBonus.id}
                payload={human.tetrisBonus}
                onDone={human.dismissTetrisBonus}
              />
            ) : null}
            {humanLost && !cpuLost ? (
              <div className="overlay overlay--major">
                <p className="overlay__title">Topped out</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="battle-panel">
          <h3 className="battle-panel__heading">CPU</h3>
          <div className="battle-panel__hud">
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Score</span>
              <span className="hud__value hud__value--sm">{cpu.score.toLocaleString()}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Lines</span>
              <span className="hud__value hud__value--sm">{cpu.lines}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Lv</span>
              <span className="hud__value hud__value--sm">{cpu.level}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Sent</span>
              <span className="hud__value hud__value--sm">{cpu.garbageSent}</span>
            </div>
            <div className="hud__panel hud__panel--inline">
              <span className="hud__label">Tetris</span>
              <span className="hud__value hud__value--sm">{cpu.tetrisStreak}</span>
            </div>
          </div>
          <div className="battle-panel__previews">
            <div className="battle-panel__preview-col">
              <span className="hud__label">Hold</span>
              <HoldPreview type={cpu.holdType} />
            </div>
            <div className="battle-panel__preview-col">
              <span className="hud__label">Next</span>
              <NextPiecePreview type={cpu.nextType} />
            </div>
          </div>
          <div className="board-wrap board-wrap--battle">
            <TetrisBoard
              board={cpu.board}
              current={cpu.current}
              flashRows={cpu.flashRows}
              flashMode={cpu.flashMode}
            />
            {cpu.tetrisBonus ? (
              <TetrisBonusFloat
                key={cpu.tetrisBonus.id}
                payload={cpu.tetrisBonus}
                onDone={cpu.dismissTetrisBonus}
              />
            ) : null}
            {cpuLost && !humanLost ? (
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
