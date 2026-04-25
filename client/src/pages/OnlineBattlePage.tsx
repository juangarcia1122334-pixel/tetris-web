import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { usePlayfieldBgm } from "../audio/usePlayfieldBgm";
import { useAuth } from "../auth/AuthContext";
import { useGameSettings } from "../settings/SettingsContext";
import { TetrisBoard } from "../game/TetrisBoard";
import { TetrisBonusFloat } from "../game/TetrisBonusFloat";
import { emptyBoard } from "../game/tetrisLogic";
import { HoldPreview, NextPiecePreview } from "../game/NextPiecePreview";
import { useTetrisGame } from "../game/useTetrisGame";
import { getBattleWsUrl } from "../online/wsUrl";
import { parseOpponentSnapshot, type OpponentSnapshot } from "../online/opponentSnapshot";

type Phase =
  | "connecting"
  | "lobby"
  | "waiting_opponent"
  | "playing"
  | "disconnected"
  | "opponent_won"
  | "you_won";

const emptyOpp: OpponentSnapshot = {
  board: emptyBoard(),
  current: null,
  score: 0,
  lines: 0,
  level: 1,
  nextType: 1,
  holdType: null,
  flashRows: [],
  flashMode: "normal",
  tetrisStreak: 0,
};

/**
 * 1v1 over WebSocket: same versus garbage as local, opponent board via periodic sync.
 */
export function OnlineBattlePage() {
  const { user, ready, token } = useAuth();
  const { settings } = useGameSettings();

  const [phase, setPhase] = useState<Phase>("connecting");
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [role, setRole] = useState<"p1" | "p2" | null>(null);
  const [opponentName, setOpponentName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [joinInput, setJoinInput] = useState("");

  const [matchId, setMatchId] = useState(0);
  const [opponentView, setOpponentView] = useState<OpponentSnapshot | null>(null);
  const [youWin, setYouWin] = useState(false);
  const [peerGone, setPeerGone] = useState(false);

  const incomingRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const gameOverSentRef = useRef(false);
  const gameSnapshotRef = useRef<ReturnType<typeof useTetrisGame> | null>(null);

  useEffect(() => {
    if (!ready || !user || !token) return;
    setPhase("connecting");
    setErrorMsg(null);
    const url = getBattleWsUrl(token);
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onopen = () => {
      setPhase("lobby");
    };
    ws.onerror = () => {
      setErrorMsg("Could not connect to game server. Is the API running on :3001?");
      setPhase("disconnected");
    };
    ws.onclose = () => {
      if (wsRef.current === ws) {
        setPhase("disconnected");
        setPeerGone(true);
        wsRef.current = null;
      }
    };
    ws.onmessage = (ev) => {
      let data: { type: string; [k: string]: unknown };
      try {
        data = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (data.type === "error") {
        setErrorMsg(String((data as { error?: string }).error || "Error"));
        return;
      }
      if (data.type === "room_created" && (data as { code?: string }).code) {
        setRoomCode(String((data as { code: string }).code).toUpperCase());
        setPhase("waiting_opponent");
        return;
      }
      if (data.type === "match_ready") {
        setRoomCode(String((data as { code: string }).code));
        setRole((data as { role: "p1" | "p2" }).role);
        setOpponentName(String((data as { opponent: string }).opponent));
        setYouWin(false);
        setPeerGone(false);
        gameOverSentRef.current = false;
        incomingRef.current = 0;
        setOpponentView({ ...emptyOpp });
        setMatchId((m) => m + 1);
        setPhase("playing");
        return;
      }
      if (data.type === "garbage") {
        const n = Math.floor(Number((data as { lines: number }).lines) || 0);
        if (n > 0) incomingRef.current += n;
        return;
      }
      if (data.type === "sync" && (data as { payload?: unknown }).payload) {
        const p = parseOpponentSnapshot((data as { payload: unknown }).payload);
        if (p) setOpponentView(p);
        return;
      }
      if (data.type === "opponent_game_over") {
        setYouWin(true);
        return;
      }
      if (data.type === "peer_left") {
        setPeerGone(true);
        setPhase("opponent_won");
        return;
      }
    };
    return () => {
      wsRef.current = null;
      try {
        ws.close();
      } catch {
        // ignore
      }
    };
  }, [ready, user, token]);

  const onSendGarbage = useCallback((n: number) => {
    const w = wsRef.current;
    if (w?.readyState === WebSocket.OPEN) {
      w.send(JSON.stringify({ type: "garbage", lines: n }));
    }
  }, []);

  const versus = useMemo(
    () => ({ incomingGarbage: incomingRef, onSendGarbage: onSendGarbage }),
    [onSendGarbage]
  );

  const playing = phase === "playing" && !peerGone;
  const game = useTetrisGame({
    enabled: ready && !!user && playing,
    controlScheme: "player1",
    versus,
    battlePaused: youWin,
    keyBindings: settings.player1,
  });

  gameSnapshotRef.current = game;

  useEffect(() => {
    if (!playing || !wsRef.current) return;
    const id = window.setInterval(() => {
      const w = wsRef.current;
      const g = gameSnapshotRef.current;
      if (!w || w.readyState !== WebSocket.OPEN || !g) return;
      w.send(
        JSON.stringify({
          type: "sync",
          payload: {
            board: g.board,
            current: g.current,
            score: g.score,
            lines: g.lines,
            level: g.level,
            nextType: g.nextType,
            holdType: g.holdType,
            flashRows: g.flashRows,
            flashMode: g.flashMode,
            tetrisStreak: g.tetrisStreak,
          },
        })
      );
    }, 110);
    return () => window.clearInterval(id);
  }, [playing, matchId]);

  useEffect(() => {
    if (game.gameOver && playing && !gameOverSentRef.current) {
      gameOverSentRef.current = true;
      const w = wsRef.current;
      if (w?.readyState === WebSocket.OPEN) {
        w.send(JSON.stringify({ type: "game_over" }));
      }
    }
  }, [game.gameOver, playing]);

  const createRoom = () => {
    setErrorMsg(null);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "create_room" }));
    }
  };

  const joinRoom = () => {
    setErrorMsg(null);
    const code = joinInput.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length !== 6) {
      setErrorMsg("Enter a 6-character room code");
      return;
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "join_room", code }));
    }
  };

  const bgmMatchEnded =
    !ready || !user || !playing || youWin || game.gameOver || peerGone;
  usePlayfieldBgm(bgmMatchEnded);

  if (!ready) {
    return (
      <div className="page page--center">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  const remote = opponentView ?? emptyOpp;
  const showWinner = youWin;
  const showLoser = game.gameOver && !youWin;

  return (
    <div className="page page--game page--online">
      <header className="gamebar">
        <div className="gamebar__back">
          <Link className="link-back" to="/">
            ← Menu
          </Link>
          <Link className="link-back link-back--muted" to="/settings">
            Settings
          </Link>
        </div>
        <h1 className="gamebar__title">Online battle</h1>
        <div className="gamebar__actions" />
      </header>

      {phase === "connecting" ? (
        <p className="muted">Connecting to server…</p>
      ) : null}

      {phase === "lobby" || phase === "waiting_opponent" ? (
        <section className="card online-lobby">
          <h2 className="online-lobby__title">Create or join</h2>
          <p className="online-lobby__hint">
            One player creates a room and shares the code; the other joins. Same garbage rules as local
            multiplayer (synced over the network).
          </p>
          {errorMsg ? <p className="form__error online-lobby__err">{errorMsg}</p> : null}
          <div className="online-lobby__row">
            <button type="button" className="btn btn--primary" onClick={createRoom} disabled={phase === "waiting_opponent"}>
              Create room
            </button>
            {roomCode && phase === "waiting_opponent" ? (
              <p className="online-lobby__code">
                Code: <strong>{roomCode}</strong> — share with your opponent
              </p>
            ) : null}
          </div>
          <div className="online-lobby__join">
            <label className="field online-lobby__field">
              <span>Join with code</span>
              <input
                className="online-lobby__input"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                maxLength={8}
                placeholder="A1B2C3"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </label>
            <button type="button" className="btn" onClick={joinRoom}>
              Join
            </button>
          </div>
        </section>
      ) : null}

      {phase === "playing" || phase === "opponent_won" ? (
        <div className="battle-grid online-battle-grid" key={matchId}>
          <div className="battle-panel">
            <h3 className="battle-panel__heading">You{role ? ` (${role === "p1" ? "P1" : "P2"})` : ""}</h3>
            <div className="battle-panel__hud">
              <div className="hud__panel hud__panel--inline">
                <span className="hud__label">Score</span>
                <span className="hud__value hud__value--sm">{game.score.toLocaleString()}</span>
              </div>
              <div className="hud__panel hud__panel--inline">
                <span className="hud__label">Lines</span>
                <span className="hud__value hud__value--sm">{game.lines}</span>
              </div>
              <div className="hud__panel hud__panel--inline">
                <span className="hud__label">Sent</span>
                <span className="hud__value hud__value--sm">{game.garbageSent}</span>
              </div>
              <div className="hud__panel hud__panel--inline">
                <span className="hud__label">Tetris</span>
                <span className="hud__value hud__value--sm">{game.tetrisStreak}</span>
              </div>
            </div>
            <div className="battle-panel__previews">
              <div className="battle-panel__preview-col">
                <span className="hud__label">Hold</span>
                <HoldPreview type={game.holdType} />
                <button
                  type="button"
                  className="btn btn--ghost btn--xs battle-panel__hold-btn"
                  onClick={() => game.swapHold()}
                  disabled={game.gameOver || youWin || peerGone}
                >
                  Hold
                </button>
              </div>
              <div className="battle-panel__preview-col">
                <span className="hud__label">Next</span>
                <NextPiecePreview type={game.nextType} />
              </div>
            </div>
            <div className="board-wrap board-wrap--battle">
              <TetrisBoard
                board={game.board}
                current={game.current}
                flashRows={game.flashRows}
                flashMode={game.flashMode}
              />
              {game.tetrisBonus ? (
                <TetrisBonusFloat
                  key={game.tetrisBonus.id}
                  payload={game.tetrisBonus}
                  onDone={game.dismissTetrisBonus}
                />
              ) : null}
              {showLoser ? (
                <div className="overlay overlay--major">
                  <p className="overlay__title">Topped out</p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="battle-panel">
            <h3 className="battle-panel__heading">
              {opponentName ? `Opponent: ${opponentName}` : "Opponent"}
            </h3>
            <div className="battle-panel__hud">
              <div className="hud__panel hud__panel--inline">
                <span className="hud__label">Score</span>
                <span className="hud__value hud__value--sm">{remote.score.toLocaleString()}</span>
              </div>
              <div className="hud__panel hud__panel--inline">
                <span className="hud__label">Lines</span>
                <span className="hud__value hud__value--sm">{remote.lines}</span>
              </div>
              <div className="hud__panel hud__panel--inline">
                <span className="hud__label">Tetris</span>
                <span className="hud__value hud__value--sm">{remote.tetrisStreak}</span>
              </div>
            </div>
            <div className="battle-panel__previews">
              <div className="battle-panel__preview-col">
                <span className="hud__label">Hold</span>
                <HoldPreview type={remote.holdType} />
              </div>
              <div className="battle-panel__preview-col">
                <span className="hud__label">Next</span>
                <NextPiecePreview type={remote.nextType} />
              </div>
            </div>
            <div className="board-wrap board-wrap--battle online-remote-board">
              <TetrisBoard
                board={remote.board}
                current={remote.current}
                flashRows={remote.flashRows}
                flashMode={remote.flashMode}
                ghost
              />
              {showWinner ? (
                <div className="overlay overlay--major">
                  <p className="overlay__title">You win</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {peerGone && phase === "opponent_won" ? (
        <div className="battle-pause-banner online-peer-banner">Opponent disconnected</div>
      ) : null}

      {phase === "disconnected" ? (
        <p className="muted">
          Connection lost. <Link to="/play/online">Reload</Link> the page to try again.
        </p>
      ) : null}
    </div>
  );
}
