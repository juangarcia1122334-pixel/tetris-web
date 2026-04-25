import { Link, Navigate } from "react-router-dom";
import { usePlayfieldBgm } from "../audio/usePlayfieldBgm";
import { useAuth } from "../auth/AuthContext";
import { useGameSettings } from "../settings/SettingsContext";
import { TetrisBoard } from "../game/TetrisBoard";
import { TetrisBonusFloat } from "../game/TetrisBonusFloat";
import { HoldPreview, NextPiecePreview } from "../game/NextPiecePreview";
import { useTetrisGame } from "../game/useTetrisGame";

export function SinglePlayerPage() {
  const { user, ready } = useAuth();
  const { settings } = useGameSettings();
  const {
    board,
    current,
    nextType,
    holdType,
    score,
    lines,
    level,
    tetrisStreak,
    gameOver,
    paused,
    flashRows,
    flashMode,
    tetrisBonus,
    dismissTetrisBonus,
    reset,
    togglePause,
    swapHold,
  } = useTetrisGame({ enabled: ready && !!user, keyBindings: settings.solo });

  usePlayfieldBgm(!ready || !user || gameOver);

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
        <h1 className="gamebar__title">Solo marathon</h1>
        <div className="gamebar__actions">
          <button type="button" className="btn btn--ghost" onClick={togglePause} disabled={gameOver}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button type="button" className="btn" onClick={reset}>
            Restart
          </button>
        </div>
      </header>

      <div className="game-layout">
        <aside className="hud">
          <div className="hud__panel">
            <p className="hud__label">Score</p>
            <p className="hud__value">{score.toLocaleString()}</p>
          </div>
          <div className="hud__panel">
            <p className="hud__label">Lines</p>
            <p className="hud__value">{lines}</p>
          </div>
          <div className="hud__panel">
            <p className="hud__label">Level</p>
            <p className="hud__value">{level}</p>
          </div>
          <div className="hud__panel">
            <p className="hud__label">Tetris streak</p>
            <p className="hud__value">{tetrisStreak}</p>
          </div>
          <div className="hud__panel">
            <p className="hud__label">Hold</p>
            <HoldPreview type={holdType} />
            <button type="button" className="btn btn--ghost" onClick={swapHold} disabled={gameOver}>
              Hold
            </button>
          </div>
          <div className="hud__panel">
            <p className="hud__label">Next</p>
            <NextPiecePreview type={nextType} />
          </div>
        </aside>

        <div className="board-wrap">
          <TetrisBoard board={board} current={current} flashRows={flashRows} flashMode={flashMode} />
          {tetrisBonus ? (
            <TetrisBonusFloat key={tetrisBonus.id} payload={tetrisBonus} onDone={dismissTetrisBonus} />
          ) : null}
          {paused && !gameOver ? <div className="overlay">Paused</div> : null}
          {gameOver ? (
            <div className="overlay overlay--major">
              <p className="overlay__title">Game over</p>
              <p className="overlay__sub">Final score {score.toLocaleString()}</p>
              <button type="button" className="btn btn--primary" onClick={reset}>
                Play again
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
