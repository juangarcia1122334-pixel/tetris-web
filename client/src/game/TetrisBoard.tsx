import type { ActivePiece, Cell } from "./tetrisTypes";
import { COLS, HIDDEN_ROWS, PIECE_COLORS, VISIBLE_ROWS } from "./tetrisTypes";
import { collide, getMatrix } from "./tetrisLogic";
import { solidMinoStyle } from "./minoStyle";

type Props = {
  board: Cell[][];
  current: ActivePiece | null;
  ghost?: boolean;
  flashRows?: number[];
  flashMode?: "normal" | "tetris";
};

function ghostY(board: Cell[][], piece: ActivePiece): number {
  let g = { ...piece };
  while (!collide(board, g, 0, 1)) g = { ...g, y: g.y + 1 };
  return g.y;
}

export function TetrisBoard({
  board,
  current,
  ghost = true,
  flashRows = [],
  flashMode = "normal",
}: Props) {
  const flashing = new Set(flashRows);
  const cells: { c: Cell; ghost: boolean }[][] = Array.from(
    { length: VISIBLE_ROWS },
    (_, r) =>
      Array.from({ length: COLS }, (_, col) => ({
        c: board[r + HIDDEN_ROWS][col] as Cell,
        ghost: false,
      }))
  );

  const paint = (piece: ActivePiece, isGhost: boolean) => {
    const m = getMatrix(piece);
    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < m[y].length; x++) {
        if (!m[y][x]) continue;
        const row = piece.y + y - HIDDEN_ROWS;
        const col = piece.x + x;
        if (row < 0 || row >= VISIBLE_ROWS || col < 0 || col >= COLS) continue;
        const t = m[y][x] as Cell;
        if (isGhost && cells[row][col].c === 0) {
          cells[row][col] = { c: t, ghost: true };
        }
        if (!isGhost) {
          cells[row][col] = { c: t, ghost: false };
        }
      }
    }
  };

  if (current) {
    if (ghost) {
      paint({ ...current, y: ghostY(board, current) }, true);
    }
    paint(current, false);
  }

  return (
    <div
      className="tetris-board"
      style={{ gridTemplateColumns: `repeat(${COLS}, var(--cell))` }}
      role="grid"
      aria-label="Tetris playfield"
    >
      {cells.map((row, ri) =>
        row.map((cell, ci) => (
          <div
            key={`${ri}-${ci}`}
            className={`tetris-cell${cell.ghost ? " tetris-cell--ghost" : ""}${
              flashing.has(ri + HIDDEN_ROWS) ? " tetris-cell--flash" : ""
            }${
              flashing.has(ri + HIDDEN_ROWS) && flashMode === "tetris" ? " tetris-cell--flash-tetris" : ""
            }`}
            style={
              flashing.has(ri + HIDDEN_ROWS)
                ? {
                    background:
                      flashMode === "tetris"
                        ? "linear-gradient(90deg,#ff2d55,#ff9500,#ffd60a,#34c759,#0a84ff,#5e5ce6,#ff2d55)"
                        : "rgba(255,255,255,0.95)",
                    backgroundSize: flashMode === "tetris" ? "300% 100%" : undefined,
                    borderRadius: 1,
                    boxShadow:
                      flashMode === "tetris"
                        ? "0 0 18px rgba(255,255,255,0.35), 0 0 18px rgba(10,132,255,0.18), inset 0 0 0 1px rgba(0,0,0,0.35)"
                        : "0 0 14px rgba(255,255,255,0.35), inset 0 0 0 1px rgba(0,0,0,0.35)",
                  }
                : cell.c === 0
                ? {
                    background: "var(--cell-empty-bg)",
                    borderRadius: 1,
                    boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.55)",
                  }
                : solidMinoStyle(PIECE_COLORS[cell.c], cell.ghost)
            }
          />
        ))
      )}
    </div>
  );
}
