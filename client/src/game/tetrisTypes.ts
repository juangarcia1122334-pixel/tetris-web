export const COLS = 10;
export const ROWS = 24;
export const HIDDEN_ROWS = 4;
export const VISIBLE_ROWS = ROWS - HIDDEN_ROWS;

/** 1–7 minos, 8 = versus garbage blocks */
export type Cell = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type PieceType = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ActivePiece = {
  type: PieceType;
  rotation: number;
  x: number;
  y: number;
};

/** Solid guideline-style fills (readable on dark playfield). */
export const PIECE_COLORS: Record<Cell, string> = {
  0: "transparent",
  1: "#41c4df",
  2: "#f2d00d",
  3: "#a347c4",
  4: "#3dcc7a",
  5: "#e84855",
  6: "#2b6cb0",
  7: "#e09020",
  8: "#5a6169",
};
