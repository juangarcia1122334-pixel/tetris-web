import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import type { ActivePiece, Cell, PieceType } from "./tetrisTypes";
import type { ControlPreset, CpuDifficulty } from "../settings/types";
import {
  DEFAULT_PLAYER1,
  DEFAULT_PLAYER2,
  DEFAULT_SOLO,
} from "../settings/types";
import { chooseCpuPlacement, getCpuTickMs } from "./cpuOpponent";
import { gameAudio } from "../audio/gameAudio";
import type { TetrisBonusPayload } from "./TetrisBonusFloat";
import {
  addGarbageLines,
  clearLines,
  collide,
  computeGarbageAttack,
  dropMsForLevelAndScore,
  emptyBoard,
  isGameOver,
  merge,
  randomPieceType,
  scoreForLines,
  spawnPiece,
} from "./tetrisLogic";

const WALL_KICKS = [0, -1, 1, -2, 2];
const LINE_CLEAR_FLASH_MS = 140;

export type ControlScheme = "solo" | "player1" | "player2";

function tryRotate(board: Cell[][], piece: ActivePiece): ActivePiece | null {
  /** Blue J (type 6) uses +1 through SHAPES; other minos use +3 so their spin still matches the prior global feel. */
  const nextRot =
    piece.type === 6 ? (piece.rotation + 1) % 4 : (piece.rotation + 3) % 4;
  const candidateBase = { ...piece, rotation: nextRot };
  for (const dx of WALL_KICKS) {
    const p = { ...candidateBase, x: piece.x + dx };
    if (!collide(board, p)) return p;
  }
  return null;
}

export type UseTetrisOptions = {
  enabled: boolean;
  onProgress?: (s: {
    score: number;
    lines: number;
    level: number;
    status: "playing" | "gameover";
  }) => void;
  controlScheme?: ControlScheme;
  /** When set, enables garbage sends/receives (local versus). */
  versus?: {
    incomingGarbage: MutableRefObject<number>;
    onSendGarbage: (lines: number) => void;
  };
  /** Shared pause for both players (versus only). */
  battlePaused?: boolean;
  /** Physical keys for this scheme (from Settings). Omit to use built-in defaults. */
  keyBindings?: ControlPreset;
  /** Bot controls this well (no keyboard; heuristic tick). */
  cpu?: {
    enabled: boolean;
    /** Falls back from `difficulty` when omitted. */
    tickMs?: number;
    difficulty?: CpuDifficulty;
  };
};

export function useTetrisGame(options: UseTetrisOptions) {
  const {
    enabled,
    onProgress,
    controlScheme = "solo",
    versus,
    battlePaused = false,
    keyBindings,
    cpu,
  } = options;

  const preset: ControlPreset =
    keyBindings ??
    (controlScheme === "solo"
      ? DEFAULT_SOLO
      : controlScheme === "player1"
        ? DEFAULT_PLAYER1
        : DEFAULT_PLAYER2);

  const onProgressRef = useRef(onProgress);
  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const [board, setBoard] = useState<Cell[][]>(() => emptyBoard());
  const [current, setCurrent] = useState<ActivePiece | null>(null);
  const [nextType, setNextType] = useState<PieceType>(() => randomPieceType());
  const [holdType, setHoldTypeState] = useState<PieceType | null>(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [tetrisStreak, setTetrisStreak] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [internalPaused, setInternalPaused] = useState(false);
  const [garbageSent, setGarbageSent] = useState(0);
  const [flashRows, setFlashRows] = useState<number[]>([]);
  const [flashMode, setFlashMode] = useState<"normal" | "tetris">("normal");
  const [tetrisBonus, setTetrisBonus] = useState<TetrisBonusPayload | null>(null);
  const prevGameOverRef = useRef(false);
  const bonusPopupIdRef = useRef(0);

  const versusComboRef = useRef(0);
  const versusB2BRef = useRef(false);
  const tetrisStreakRef = useRef(0);

  const holdTypeRef = useRef<PieceType | null>(null);
  const canHoldRef = useRef(true);
  const activePieceSeqRef = useRef(0);
  const cpuPlanRef = useRef<{ seq: number; rot: number; x: number } | null>(null);

  const setHoldSlot = useCallback((t: PieceType | null) => {
    holdTypeRef.current = t;
    setHoldTypeState(t);
  }, []);

  const effectivePaused = versus ? battlePaused : internalPaused;

  const boardRef = useRef(board);
  const currentRef = useRef(current);
  const nextTypeRef = useRef(nextType);
  const scoreRef = useRef(score);
  const linesRef = useRef(lines);
  const levelRef = useRef(level);
  const gameOverRef = useRef(gameOver);
  const pausedRef = useRef(effectivePaused);
  const clearFlashTimeoutRef = useRef<number | null>(null);

  const dismissTetrisBonus = useCallback(() => {
    setTetrisBonus(null);
  }, []);

  useEffect(() => {
    boardRef.current = board;
  }, [board]);
  useEffect(() => {
    currentRef.current = current;
  }, [current]);
  useEffect(() => {
    nextTypeRef.current = nextType;
  }, [nextType]);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);
  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);
  useEffect(() => {
    levelRef.current = level;
  }, [level]);
  useEffect(() => {
    gameOverRef.current = gameOver;
  }, [gameOver]);
  useEffect(() => {
    pausedRef.current = effectivePaused;
  }, [effectivePaused]);

  const emitProgress = useCallback((status: "playing" | "gameover") => {
    onProgressRef.current?.({
      score: scoreRef.current,
      lines: linesRef.current,
      level: levelRef.current,
      status,
    });
  }, []);

  const spawnNext = useCallback(
    (b: Cell[][], spawnType: PieceType) => {
      const piece = spawnPiece(spawnType);
      const upcoming = randomPieceType();
      if (collide(b, piece)) {
        setGameOver(true);
        gameOverRef.current = true;
        setCurrent(null);
        currentRef.current = null;
        emitProgress("gameover");
        return;
      }
      setCurrent(piece);
      currentRef.current = piece;
      setNextType(upcoming);
      nextTypeRef.current = upcoming;
      canHoldRef.current = true;
      activePieceSeqRef.current += 1;
    },
    [emitProgress]
  );

  const lockPiece = useCallback(
    (b: Cell[][], piece: ActivePiece) => {
      const spawnType = nextTypeRef.current;
      const merged = merge(b, piece);
      const { board: clearedBoard, cleared, clearedRows } = clearLines(merged);
      gameAudio.playLockOrClear(cleared);

      if (clearFlashTimeoutRef.current !== null) {
        window.clearTimeout(clearFlashTimeoutRef.current);
        clearFlashTimeoutRef.current = null;
      }

      if (cleared > 0) {
        const isTetris = cleared === 4;
        boardRef.current = merged;
        setBoard(merged);
        setCurrent(null);
        currentRef.current = null;
        setFlashRows(clearedRows);
        setFlashMode(isTetris ? "tetris" : "normal");
      }

      const applyLineClearScoring = () => {
        if (cleared === 0) return;

        if (cleared === 4) {
          const base = scoreForLines(4, levelRef.current);
          const streakBefore = tetrisStreakRef.current;
          const add = Math.round(base * (1 + 0.5 * streakBefore));
          const bonus = add - base;
          const streakAfter = streakBefore + 1;
          tetrisStreakRef.current = streakAfter;
          setTetrisStreak(streakAfter);
          bonusPopupIdRef.current += 1;
          setTetrisBonus({
            id: bonusPopupIdRef.current,
            total: add,
            bonus,
            streak: streakAfter,
          });
          setScore((s: number) => {
            const ns = s + add;
            scoreRef.current = ns;
            return ns;
          });
        } else {
          tetrisStreakRef.current = 0;
          setTetrisStreak(0);
          const add = scoreForLines(cleared, levelRef.current);
          setScore((s: number) => {
            const ns = s + add;
            scoreRef.current = ns;
            return ns;
          });
        }

        setLines((ln: number) => {
          const n = ln + cleared;
          linesRef.current = n;
          const lv = Math.floor(n / 10) + 1;
          levelRef.current = lv;
          setLevel(lv);
          return n;
        });
      };

      const finalize = () => {
        setFlashRows([]);
        setFlashMode("normal");

        if (versus) {
          if (cleared > 0) {
            const atk = computeGarbageAttack({
              clearedLines: cleared,
              comboStreakBefore: versusComboRef.current,
              lastWasTetris: versusB2BRef.current,
            });
            versusComboRef.current = atk.comboStreakAfter;
            versusB2BRef.current = atk.lastWasTetris;
            if (atk.outgoingLines > 0) {
              versus.onSendGarbage(atk.outgoingLines);
              setGarbageSent((g: number) => g + atk.outgoingLines);
            }
          } else {
            versusComboRef.current = 0;
            versusB2BRef.current = false;
          }

          let incoming = versus.incomingGarbage.current;
          const cancelled = Math.min(incoming, cleared);
          incoming -= cancelled;
          versus.incomingGarbage.current = incoming;

          let boardAfter = clearedBoard;
          if (incoming > 0) {
            boardAfter = addGarbageLines(clearedBoard, incoming);
            versus.incomingGarbage.current = 0;
          }

          boardRef.current = boardAfter;
          setBoard(boardAfter);

          applyLineClearScoring();

          if (isGameOver(boardAfter)) {
            setGameOver(true);
            gameOverRef.current = true;
            setCurrent(null);
            currentRef.current = null;
            emitProgress("gameover");
            return;
          }

          spawnNext(boardAfter, spawnType);
          return;
        }

        boardRef.current = clearedBoard;
        setBoard(clearedBoard);

        applyLineClearScoring();

        if (isGameOver(clearedBoard)) {
          setGameOver(true);
          gameOverRef.current = true;
          setCurrent(null);
          currentRef.current = null;
          emitProgress("gameover");
          return;
        }

        spawnNext(clearedBoard, spawnType);
      };

      if (cleared > 0) {
        clearFlashTimeoutRef.current = window.setTimeout(() => {
          clearFlashTimeoutRef.current = null;
          finalize();
        }, LINE_CLEAR_FLASH_MS);
        return;
      }

      finalize();
    },
    [emitProgress, spawnNext, versus]
  );

  const reset = useCallback(() => {
    if (clearFlashTimeoutRef.current !== null) {
      window.clearTimeout(clearFlashTimeoutRef.current);
      clearFlashTimeoutRef.current = null;
    }
    const b = emptyBoard();
    boardRef.current = b;
    setBoard(b);
    setScore(0);
    scoreRef.current = 0;
    setLines(0);
    linesRef.current = 0;
    setLevel(1);
    levelRef.current = 1;
    setTetrisStreak(0);
    tetrisStreakRef.current = 0;
    setGameOver(false);
    gameOverRef.current = false;
    setInternalPaused(false);
    pausedRef.current = false;
    setGarbageSent(0);
    setFlashRows([]);
    setFlashMode("normal");
    setTetrisBonus(null);
    versusComboRef.current = 0;
    versusB2BRef.current = false;
    setHoldSlot(null);
    canHoldRef.current = true;
    cpuPlanRef.current = null;
    activePieceSeqRef.current = 0;
    if (versus) {
      versus.incomingGarbage.current = 0;
    }
    const first = randomPieceType();
    const second = randomPieceType();
    setNextType(second);
    nextTypeRef.current = second;
    const piece = spawnPiece(first);
    if (collide(b, piece)) {
      setGameOver(true);
      gameOverRef.current = true;
      setCurrent(null);
      currentRef.current = null;
      emitProgress("gameover");
    } else {
      setCurrent(piece);
      currentRef.current = piece;
      canHoldRef.current = true;
      activePieceSeqRef.current += 1;
    }
  }, [emitProgress, versus, setHoldSlot]);

  useEffect(() => {
    if (!enabled) return;
    reset();
  }, [enabled, reset]);

  const softDropTick = useCallback(() => {
    if (!enabled || gameOverRef.current || pausedRef.current) return;
    const b = boardRef.current;
    const cur = currentRef.current;
    if (!cur) return;
    if (!collide(b, cur, 0, 1)) {
      const n = { ...cur, y: cur.y + 1 };
      currentRef.current = n;
      setCurrent(n);
      setScore((s: number) => {
        const ns = s + 1;
        scoreRef.current = ns;
        return ns;
      });
    } else {
      lockPiece(b, cur);
    }
  }, [enabled, lockPiece]);

  /** Coarse score buckets so +1 soft drop doesn’t restart the drop interval every tick. */
  const dropSpeedKey = Math.floor(Math.max(0, score) / 1200);

  // dropSpeedKey buckets score so the interval is not reset every +1; scoreRef is read so ms matches latest total when a bucket/level changes.
  useEffect(() => {
    if (!enabled || gameOver || effectivePaused) return;
    const ms = dropMsForLevelAndScore(level, scoreRef.current);
    const id = window.setInterval(softDropTick, ms);
    return () => window.clearInterval(id);
  }, [enabled, gameOver, effectivePaused, level, dropSpeedKey, softDropTick]);

  useEffect(() => {
    if (!enabled || gameOver || effectivePaused) return;
    emitProgress("playing");
  }, [enabled, gameOver, effectivePaused, emitProgress, score, lines, level]);

  useEffect(() => {
    if (gameOver && !prevGameOverRef.current) {
      gameAudio.playGameOver();
    }
    prevGameOverRef.current = gameOver;
  }, [gameOver]);

  const move = useCallback((dx: number, dy: number) => {
    if (gameOverRef.current || pausedRef.current) return;
    const c = currentRef.current;
    if (!c) return;
    const b = boardRef.current;
    if (!collide(b, c, dx, dy)) {
      const n = { ...c, x: c.x + dx, y: c.y + dy };
      currentRef.current = n;
      setCurrent(n);
    }
  }, []);

  const rotate = useCallback(() => {
    if (gameOverRef.current || pausedRef.current) return;
    const c = currentRef.current;
    if (!c) return;
    const b = boardRef.current;
    const next = tryRotate(b, c);
    if (next) {
      currentRef.current = next;
      setCurrent(next);
      if (!cpu?.enabled) {
        gameAudio.playRotate();
      }
    }
  }, [cpu?.enabled]);

  const hardDrop = useCallback(() => {
    if (gameOverRef.current || pausedRef.current) return;
    let c = currentRef.current;
    if (!c) return;
    const b = boardRef.current;
    let drops = 0;
    while (!collide(b, c, 0, 1)) {
      c = { ...c, y: c.y + 1 };
      drops++;
    }
    currentRef.current = c;
    setCurrent(c);
    setScore((s: number) => {
      const ns = s + drops * 2;
      scoreRef.current = ns;
      return ns;
    });
    lockPiece(b, c);
  }, [lockPiece]);

  const swapHold = useCallback(() => {
    if (gameOverRef.current || pausedRef.current) return;
    const cur = currentRef.current;
    if (!cur) return;
    if (!canHoldRef.current) return;

    const entering = cur.type;
    let spawnType: PieceType;

    if (holdTypeRef.current === null) {
      spawnType = nextTypeRef.current;
      const newNext = randomPieceType();
      nextTypeRef.current = newNext;
      setNextType(newNext);
    } else {
      spawnType = holdTypeRef.current;
    }

    setHoldSlot(entering);
    const piece = spawnPiece(spawnType);
    if (collide(boardRef.current, piece)) {
      setGameOver(true);
      gameOverRef.current = true;
      setCurrent(null);
      currentRef.current = null;
      emitProgress("gameover");
      return;
    }
    setCurrent(piece);
    currentRef.current = piece;
    canHoldRef.current = false;
    activePieceSeqRef.current += 1;
    gameAudio.playHold();
  }, [emitProgress, setHoldSlot]);

  const togglePause = useCallback(() => {
    if (versus || gameOver) return;
    setInternalPaused((p: boolean) => {
      const n = !p;
      pausedRef.current = n;
      return n;
    });
  }, [versus, gameOver]);

  useEffect(() => {
    if (!enabled || !cpu?.enabled || gameOver || effectivePaused) return;
    const difficulty = cpu.difficulty ?? "normal";
    const tickMs = cpu.tickMs ?? getCpuTickMs(difficulty);
    const id = window.setInterval(() => {
      if (gameOverRef.current || pausedRef.current) return;
      const cur = currentRef.current;
      if (!cur) return;
      const seq = activePieceSeqRef.current;
      let plan = cpuPlanRef.current;
      if (!plan || plan.seq !== seq) {
        const { rotation, x } = chooseCpuPlacement(boardRef.current, cur.type, difficulty);
        plan = { seq, rot: rotation % 4, x };
        cpuPlanRef.current = plan;
      }
      if (cur.rotation !== plan.rot) {
        rotate();
        return;
      }
      if (cur.x < plan.x) {
        move(1, 0);
        return;
      }
      if (cur.x > plan.x) {
        move(-1, 0);
        return;
      }
      hardDrop();
    }, tickMs);
    return () => window.clearInterval(id);
  }, [
    enabled,
    cpu?.enabled,
    cpu?.tickMs,
    cpu?.difficulty,
    gameOver,
    effectivePaused,
    move,
    rotate,
    hardDrop,
  ]);

  useEffect(() => {
    if (!enabled || cpu?.enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const hit = (codes: string[]) => codes.includes(e.code);

      if (hit(preset.moveLeft)) {
        e.preventDefault();
        move(-1, 0);
        return;
      }
      if (hit(preset.moveRight)) {
        e.preventDefault();
        move(1, 0);
        return;
      }
      if (hit(preset.softDrop)) {
        e.preventDefault();
        softDropTick();
        return;
      }
      if (hit(preset.rotate)) {
        e.preventDefault();
        rotate();
        return;
      }
      if (hit(preset.hardDrop)) {
        e.preventDefault();
        hardDrop();
        return;
      }
      if (hit(preset.hold)) {
        e.preventDefault();
        swapHold();
        return;
      }
      if (controlScheme === "solo" && preset.pause?.length && hit(preset.pause)) {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    enabled,
    cpu?.enabled,
    controlScheme,
    preset,
    move,
    rotate,
    hardDrop,
    softDropTick,
    togglePause,
    swapHold,
  ]);

  return {
    board,
    current,
    nextType,
    holdType,
    score,
    lines,
    level,
    tetrisStreak,
    gameOver,
    paused: effectivePaused,
    garbageSent,
    flashRows,
    flashMode,
    tetrisBonus,
    dismissTetrisBonus,
    reset,
    togglePause,
    swapHold,
  };
}
