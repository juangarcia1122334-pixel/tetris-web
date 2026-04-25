import type { Cell, PieceType } from "./tetrisTypes";
import { PIECE_COLORS } from "./tetrisTypes";
import { getMatrix } from "./tetrisLogic";
import { solidMinoStyleSm } from "./minoStyle";

export function HoldPreview({ type }: { type: PieceType | null }) {
  if (type === null) {
    return (
      <div className="next-preview next-preview--empty" aria-label="Hold slot empty">
        —
      </div>
    );
  }
  return <NextPiecePreview type={type} />;
}

export function NextPiecePreview({ type }: { type: PieceType }) {
  const m = getMatrix({ type, rotation: 0, x: 0, y: 0 });
  let minR = 4,
    maxR = -1,
    minC = 4,
    maxC = -1;
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (m[y][x]) {
        minR = Math.min(minR, y);
        maxR = Math.max(maxR, y);
        minC = Math.min(minC, x);
        maxC = Math.max(maxC, x);
      }
    }
  }
  if (maxR < 0) return null;
  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;

  return (
    <div
      className="next-preview"
      style={{
        gridTemplateColumns: `repeat(${cols}, var(--cell-sm))`,
        gridTemplateRows: `repeat(${rows}, var(--cell-sm))`,
      }}
    >
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          const v = m[minR + r][minC + c];
          const t = v as Cell;
          return (
            <div
              key={`${r}-${c}`}
              className="tetris-cell tetris-cell--sm"
              style={v ? solidMinoStyleSm(PIECE_COLORS[t]) : { background: "transparent" }}
            />
          );
        })
      )}
    </div>
  );
}
