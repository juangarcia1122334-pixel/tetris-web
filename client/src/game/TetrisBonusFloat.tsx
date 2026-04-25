import { useEffect } from "react";

export type TetrisBonusPayload = {
  /** Bumps on each new tetris so React remounts the animation. */
  id: number;
  total: number;
  bonus: number;
  streak: number;
};

type Props = {
  payload: TetrisBonusPayload;
  onDone: () => void;
};

const DISPLAY_MS = 2200;

export function TetrisBonusFloat({ payload, onDone }: Props) {
  useEffect(() => {
    const t = window.setTimeout(onDone, DISPLAY_MS);
    return () => window.clearTimeout(t);
  }, [onDone, payload.id]);

  return (
    <div className="tetris-bonus-float" aria-live="polite">
      <div className="tetris-bonus-float__glow" />
      <div className="tetris-bonus-float__content">
        <p className="tetris-bonus-float__label">TETRIS</p>
        {payload.bonus > 0 ? (
          <p className="tetris-bonus-float__bonus">+{payload.bonus.toLocaleString()} bonus</p>
        ) : null}
        <p className="tetris-bonus-float__total">+{payload.total.toLocaleString()}</p>
        {payload.streak > 1 ? (
          <p className="tetris-bonus-float__streak">Streak x{payload.streak}</p>
        ) : null}
      </div>
    </div>
  );
}
