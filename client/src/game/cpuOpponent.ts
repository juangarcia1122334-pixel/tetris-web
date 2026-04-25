import type { ActivePiece, Cell, PieceType } from "./tetrisTypes";
import { COLS, ROWS } from "./tetrisTypes";
import type { CpuDifficulty } from "../settings/types";
import { clearLines, collide, merge, spawnPiece } from "./tetrisLogic";

function columnHeight(board: Cell[][], col: number): number {
  let h = 0;
  for (let r = 0; r < ROWS; r++) {
    if (board[r][col]) h = ROWS - r;
  }
  return h;
}

function aggregateHeight(board: Cell[][]): number {
  let s = 0;
  for (let c = 0; c < COLS; c++) s += columnHeight(board, c);
  return s;
}

function countHoles(board: Cell[][]): number {
  let holes = 0;
  for (let c = 0; c < COLS; c++) {
    let blockSeen = false;
    for (let r = 0; r < ROWS; r++) {
      if (board[r][c]) blockSeen = true;
      else if (blockSeen) holes++;
    }
  }
  return holes;
}

function bumpiness(board: Cell[][]): number {
  let sum = 0;
  for (let c = 0; c < COLS - 1; c++) {
    sum += Math.abs(columnHeight(board, c) - columnHeight(board, c + 1));
  }
  return sum;
}

const WEIGHTS: Record<
  CpuDifficulty,
  { line: number; hole: number; agg: number; bump: number; maxH: number; noise: number }
> = {
  beginner: { line: 620, hole: 85, agg: 4, bump: 12, maxH: 14, noise: 55 },
  easy: { line: 780, hole: 95, agg: 5, bump: 14, maxH: 17, noise: 42 },
  normal: { line: 1080, hole: 125, agg: 6, bump: 17, maxH: 22, noise: 22 },
  hard: { line: 1380, hole: 165, agg: 8, bump: 21, maxH: 30, noise: 8 },
  expert: { line: 1680, hole: 195, agg: 10, bump: 25, maxH: 36, noise: 1.2 },
};

/** Chance to intentionally pick a weaker placement (after sorting by score). */
const SUBOPTIMAL_CHANCE: Record<CpuDifficulty, number> = {
  beginner: 0.52,
  easy: 0.38,
  normal: 0.2,
  hard: 0.07,
  expert: 0,
};

/**
 * When going suboptimal, random pick starts this far down the sorted list (0 = best only).
 * Higher = worse picks on average.
 */
const SUBOPTIMAL_FLOOR_FRAC: Record<CpuDifficulty, number> = {
  beginner: 0.58,
  easy: 0.42,
  normal: 0.28,
  hard: 0.12,
  expert: 0,
};

function scoreLanding(
  boardAfterClear: Cell[][],
  linesCleared: number,
  difficulty: CpuDifficulty
): number {
  const w = WEIGHTS[difficulty];
  const holes = countHoles(boardAfterClear);
  const agg = aggregateHeight(boardAfterClear);
  const bump = bumpiness(boardAfterClear);
  const maxH = Math.max(...Array.from({ length: COLS }, (_, c) => columnHeight(boardAfterClear, c)));
  return (
    linesCleared * w.line -
    holes * w.hole -
    agg * w.agg -
    bump * w.bump -
    maxH * w.maxH +
    Math.random() * w.noise
  );
}

/** Delay between bot actions (move / rotate / drop). Larger = slower CPU. */
export function getCpuTickMs(difficulty: CpuDifficulty): number {
  switch (difficulty) {
    case "beginner":
      return 300;
    case "easy":
      return 235;
    case "normal":
      return 175;
    case "hard":
      return 125;
    case "expert":
      return 78;
    default:
      return 175;
  }
}

type Placement = Pick<ActivePiece, "rotation" | "x">;

/**
 * Picks a rotation and landing column by simulating drops from spawn height (simple heuristic bot).
 */
export function chooseCpuPlacement(
  board: Cell[][],
  pieceType: PieceType,
  difficulty: CpuDifficulty = "normal"
): Placement {
  const scored: { placement: Placement; score: number }[] = [];

  for (let rot = 0; rot < 4; rot++) {
    const base = spawnPiece(pieceType);
    base.rotation = rot;
    for (let x = -3; x <= COLS + 2; x++) {
      base.x = x;
      if (collide(board, base)) continue;
      let dropped = { ...base };
      while (!collide(board, dropped, 0, 1)) dropped = { ...dropped, y: dropped.y + 1 };
      const merged = merge(board, dropped);
      const { board: clearedBoard, cleared } = clearLines(merged);
      const s = scoreLanding(clearedBoard, cleared, difficulty);
      scored.push({ placement: { rotation: rot, x: dropped.x }, score: s });
    }
  }

  if (scored.length === 0) return { rotation: 0, x: 3 };

  scored.sort((a, b) => b.score - a.score);

  const chance = SUBOPTIMAL_CHANCE[difficulty];
  const floorFrac = SUBOPTIMAL_FLOOR_FRAC[difficulty];
  if (chance > 0 && scored.length >= 4 && Math.random() < chance) {
    const lo = Math.max(0, Math.floor(scored.length * floorFrac));
    const span = Math.max(1, scored.length - lo);
    const pick = scored[lo + Math.floor(Math.random() * span)];
    return pick.placement;
  }

  return scored[0].placement;
}
