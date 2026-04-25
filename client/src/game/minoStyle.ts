import type { CSSProperties } from "react";

/** Rigid “plastic block” look: dark outline + top-left highlight + bottom-right shade (Tetris-style). */
export function solidMinoStyle(fill: string, ghost: boolean): CSSProperties {
  if (ghost) {
    return {
      background: fill,
      opacity: 0.42,
      borderRadius: 2,
      boxShadow:
        "inset 0 0 0 2px rgba(8,8,12,0.92), inset 2px 2px 0 rgba(255,255,255,0.2), inset -2px -2px 0 rgba(0,0,0,0.45)",
    };
  }
  return {
    background: fill,
    borderRadius: 2,
    boxShadow:
      "0 0 0 1px #050508, inset 0 0 0 1px #050508, inset 3px 3px 0 rgba(255,255,255,0.32), inset -2px -2px 0 rgba(0,0,0,0.48)",
  };
}

export function solidMinoStyleSm(fill: string): CSSProperties {
  return {
    background: fill,
    borderRadius: 1,
    boxShadow:
      "0 0 0 1px #050508, inset 0 0 0 1px #050508, inset 2px 2px 0 rgba(255,255,255,0.28), inset -1px -1px 0 rgba(0,0,0,0.45)",
  };
}
