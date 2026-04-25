import type { ActivePiece, Cell, PieceType } from "../game/tetrisTypes";
import { COLS, ROWS } from "../game/tetrisTypes";
import { emptyBoard } from "../game/tetrisLogic";

function isCell(n: number): n is Cell {
  return n === 0 || (n >= 1 && n <= 8);
}

function validateBoard(b: unknown): Cell[][] {
  if (!Array.isArray(b) || b.length !== ROWS) return emptyBoard();
  const out: Cell[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const row = b[r];
    if (!Array.isArray(row) || row.length !== COLS) {
      return emptyBoard();
    }
    out.push(
      row.map((c) => {
        const n = Number(c);
        return (isCell(n) ? n : 0) as Cell;
      })
    );
  }
  return out;
}

function validatePiece(p: unknown): ActivePiece | null {
  if (!p || typeof p !== "object") return null;
  const o = p as Record<string, unknown>;
  const type = Math.floor(Number(o.type));
  const rot = Math.floor(Number(o.rotation));
  const x = Math.floor(Number(o.x));
  const y = Math.floor(Number(o.y));
  if (type < 0 || type > 7) return null;
  if (rot < 0 || rot > 3) return null;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (x < -4 || x > COLS) return null;
  if (y < -2 || y > ROWS) return null;
  return { type: type as PieceType, rotation: rot, x, y };
}

function parseHold(v: unknown): PieceType | null {
  if (v == null || v === 0) return null;
  const t = Math.floor(Number(v));
  if (t < 1 || t > 7) return null;
  return t as PieceType;
}

export type OpponentSnapshot = {
  board: Cell[][];
  current: ActivePiece | null;
  score: number;
  lines: number;
  level: number;
  nextType: PieceType;
  holdType: PieceType | null;
  flashRows: number[];
  flashMode: "normal" | "tetris";
  tetrisStreak: number;
};

export function parseOpponentSnapshot(raw: unknown): OpponentSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const board = validateBoard(o.board);
  const nt = Math.floor(Number(o.nextType));
  return {
    board,
    current: validatePiece(o.current),
    score: Math.max(0, Math.floor(Number(o.score) || 0)),
    lines: Math.max(0, Math.floor(Number(o.lines) || 0)),
    level: Math.max(1, Math.floor(Number(o.level) || 1)),
    nextType: (nt >= 1 && nt <= 7 ? nt : 1) as PieceType,
    holdType: parseHold(o.holdType),
    flashRows: Array.isArray(o.flashRows)
      ? o.flashRows
          .map((x) => Math.floor(Number(x)))
          .filter((n) => n >= 0 && n < ROWS)
      : [],
    flashMode: o.flashMode === "tetris" ? "tetris" : "normal",
    tetrisStreak: Math.max(0, Math.floor(Number(o.tetrisStreak) || 0)),
  };
}
