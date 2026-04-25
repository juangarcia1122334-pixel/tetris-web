import type { ActivePiece, Cell, PieceType } from "./tetrisTypes";
import { COLS, ROWS } from "./tetrisTypes";

/** 4x4 matrices per rotation index (0..3), piece types 1..7 match I,O,T,S,Z,J,L */
const SHAPES: Record<PieceType, number[][][]> = {
  0: [[[0]]],
  1: [
    [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
    ],
    [
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  ],
  2: (() => {
    const o = [
      [0, 0, 0, 0],
      [0, 2, 2, 0],
      [0, 2, 2, 0],
      [0, 0, 0, 0],
    ];
    return [o, o, o, o];
  })(),
  3: [
    [
      [0, 0, 0, 0],
      [3, 3, 3, 0],
      [0, 3, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 3, 0, 0],
      [0, 3, 3, 0],
      [0, 3, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 3, 0, 0],
      [3, 3, 3, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 3, 0, 0],
      [3, 3, 0, 0],
      [0, 3, 0, 0],
      [0, 0, 0, 0],
    ],
  ],
  4: [
    [
      [0, 0, 0, 0],
      [0, 4, 4, 0],
      [4, 4, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 4, 0, 0],
      [0, 4, 4, 0],
      [0, 0, 4, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 4, 4, 0],
      [4, 4, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 4, 0, 0],
      [0, 4, 4, 0],
      [0, 0, 4, 0],
      [0, 0, 0, 0],
    ],
  ],
  5: [
    [
      [0, 0, 0, 0],
      [5, 5, 0, 0],
      [0, 5, 5, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 5, 0],
      [0, 5, 5, 0],
      [0, 5, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [5, 5, 0, 0],
      [0, 5, 5, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 5, 0],
      [0, 5, 5, 0],
      [0, 5, 0, 0],
      [0, 0, 0, 0],
    ],
  ],
  /** J (blue): each rotation is the horizontal mirror of the L piece at the same index (reverse L). */
  6: [
    [
      [0, 0, 0, 0],
      [0, 6, 6, 6],
      [0, 0, 0, 6],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 6, 0],
      [0, 0, 6, 0],
      [0, 6, 6, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 6, 0, 0],
      [0, 6, 6, 6],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 6, 6, 0],
      [0, 6, 0, 0],
      [0, 6, 0, 0],
      [0, 0, 0, 0],
    ],
  ],
  7: [
    [
      [0, 0, 0, 0],
      [7, 7, 7, 0],
      [7, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 7, 0, 0],
      [0, 7, 0, 0],
      [0, 7, 7, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 7, 0],
      [7, 7, 7, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 7, 7, 0],
      [0, 0, 7, 0],
      [0, 0, 7, 0],
      [0, 0, 0, 0],
    ],
  ],
};

export function emptyBoard(): Cell[][] {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0));
}

export function getMatrix(piece: ActivePiece): number[][] {
  const mats = SHAPES[piece.type];
  return mats[piece.rotation % mats.length];
}

export function collide(
  board: Cell[][],
  piece: ActivePiece,
  ox = 0,
  oy = 0
): boolean {
  const m = getMatrix(piece);
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (!m[y][x]) continue;
      const bx = piece.x + x + ox;
      const by = piece.y + y + oy;
      if (bx < 0 || bx >= COLS || by >= ROWS) return true;
      if (by >= 0 && board[by][bx]) return true;
    }
  }
  return false;
}

export function merge(board: Cell[][], piece: ActivePiece): Cell[][] {
  const next = board.map((row) => [...row]);
  const m = getMatrix(piece);
  const t = piece.type as Cell;
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (!m[y][x]) continue;
      const bx = piece.x + x;
      const by = piece.y + y;
      if (by >= 0 && by < ROWS && bx >= 0 && bx < COLS) {
        next[by][bx] = t;
      }
    }
  }
  return next;
}

export function clearLines(board: Cell[][]): {
  board: Cell[][];
  cleared: number;
  clearedRows: number[];
} {
  const kept: Cell[][] = [];
  let cleared = 0;
  const clearedRows: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    if (board[r].every((c) => c !== 0)) {
      cleared++;
      clearedRows.push(r);
    } else {
      kept.push(board[r]);
    }
  }
  while (kept.length < ROWS) {
    kept.unshift(Array<Cell>(COLS).fill(0));
  }
  return { board: kept.slice(0, ROWS), cleared, clearedRows };
}

export function scoreForLines(lines: number, level: number): number {
  const base = [0, 100, 300, 500, 800];
  return (base[lines] ?? 0) * level;
}

/**
 * Automatic gravity: higher level = shorter delay between downward steps (faster falling pieces).
 * Level advances every 10 lines cleared; curve is steeper than before so the speed-up is obvious.
 */
export function dropMsForLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  const startMs = 920;
  const msPerLevel = 78;
  const floorMs = 42;
  return Math.max(floorMs, startMs - (lv - 1) * msPerLevel);
}

/**
 * Same as level-based gravity, but pieces fall faster as total score increases (smooth, capped).
 * The UI re-applies the interval when score crosses coarse buckets (see useTetrisGame) to avoid
 * resetting the drop timer on every +1 from soft drop.
 */
export function dropMsForLevelAndScore(level: number, score: number): number {
  const base = dropMsForLevel(level);
  const s = Math.max(0, score);
  // Up to ~32% faster at very high score (exponential so early game is barely affected)
  const speedFromScore = 0.32 * (1 - Math.exp(-s / 65000));
  return Math.max(32, Math.round(base * (1 - speedFromScore)));
}

export function randomPieceType(): PieceType {
  const types: PieceType[] = [1, 2, 3, 4, 5, 6, 7];
  return types[Math.floor(Math.random() * types.length)];
}

export function spawnPiece(type: PieceType): ActivePiece {
  return { type, rotation: 0, x: 3, y: 0 };
}

export function isGameOver(board: Cell[][]): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c]) return true;
    }
  }
  return false;
}

/** Push incomplete garbage rows from the bottom (one random hole per line), like versus Tetris. */
export function addGarbageLines(board: Cell[][], lineCount: number): Cell[][] {
  if (lineCount <= 0) return board;
  const next = board.map((r) => [...r]);
  for (let i = 0; i < lineCount; i++) {
    next.shift();
    const hole = Math.floor(Math.random() * COLS);
    const row: Cell[] = Array(COLS).fill(8 as Cell);
    row[hole] = 0;
    next.push(row);
  }
  return next;
}

export type VersusAttackMeta = {
  outgoingLines: number;
  comboStreakAfter: number;
  lastWasTetris: boolean;
};

/**
 * Simplified Tetris 99–style garbage: doubles/triples/tetris base table, combo carry,
 * back-to-back tetris bonus. Singles send no base rows but still advance combo.
 */
export function computeGarbageAttack(args: {
  clearedLines: number;
  comboStreakBefore: number;
  lastWasTetris: boolean;
}): VersusAttackMeta {
  const { clearedLines, comboStreakBefore, lastWasTetris } = args;
  if (clearedLines === 0) {
    return { outgoingLines: 0, comboStreakAfter: 0, lastWasTetris: false };
  }
  let base = 0;
  if (clearedLines === 2) base = 1;
  else if (clearedLines === 3) base = 2;
  else if (clearedLines === 4) base = 4;

  const comboBonus = comboStreakBefore > 0 ? comboStreakBefore : 0;
  const b2bBonus = clearedLines === 4 && lastWasTetris ? 1 : 0;

  return {
    outgoingLines: base + comboBonus + b2bBonus,
    comboStreakAfter: comboStreakBefore + 1,
    lastWasTetris: clearedLines === 4,
  };
}
