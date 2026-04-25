import { useEffect } from "react";
import { Navigate, Link } from "react-router-dom";
import { gameAudio } from "../audio/gameAudio";
import { useAuth } from "../auth/AuthContext";

export function MenuPage() {
  const { user, ready, logout } = useAuth();

  useEffect(() => {
    const unlock = () => gameAudio.resume();
    document.addEventListener("click", unlock, { once: true });
    document.addEventListener("keydown", unlock, { once: true });
    return () => {
      document.removeEventListener("click", unlock);
      document.removeEventListener("keydown", unlock);
    };
  }, []);

  if (!ready) {
    return (
      <div className="page page--center">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="page page--home">
      <div className="home-backdrop" aria-hidden="true" />
      <div className="home-content">
        <header className="home-header">
          <div>
            <p className="home-header__eyebrow">Signed in as</p>
            <h1 className="home-header__name">{user.username}</h1>
          </div>
          <div className="home-header__actions">
            <Link className="home-header__link" to="/settings">
              Settings
            </Link>
            <button type="button" className="home-header__btn" onClick={logout}>
              Log out
            </button>
          </div>
        </header>

        <section className="home-hero" aria-labelledby="home-title">
          <p className="home-hero__brand" id="home-brand">
            Neon Tetris
          </p>
          <h2 className="home-hero__title" id="home-title">
            Choose your mode
          </h2>
          <p className="home-hero__lede">
            <strong>Superpowers-style scope:</strong> one clear quest per mode — solo, CPU, a local 99–style
            brawl, or a room-code duel online — with garbage, combos, and B2B pressure.
          </p>
        </section>

        <ul className="home-modes">
          <li>
            <Link className="home-tile home-tile--online" to="/play/online">
              <div className="home-tile__glow" aria-hidden="true" />
              <div className="home-tile__row">
                <span className="home-tile__icon home-tile__icon--online" aria-hidden="true" />
                <div>
                  <p className="home-tile__kicker">Online</p>
                  <h3 className="home-tile__name">Battle a friend</h3>
                </div>
              </div>
              <p className="home-tile__desc">Room code, same versus rules, both boards over the network.</p>
              <span className="home-tile__go">Get a code</span>
            </Link>
          </li>
          <li>
            <Link className="home-tile home-tile--solo" to="/play/solo">
              <div className="home-tile__glow" aria-hidden="true" />
              <div className="home-tile__row">
                <span className="home-tile__icon home-tile__icon--solo" aria-hidden="true" />
                <div>
                  <p className="home-tile__kicker">Solo</p>
                  <h3 className="home-tile__name">Marathon</h3>
                </div>
              </div>
              <p className="home-tile__desc">Levels, line clears, and a straight path to a high score.</p>
              <span className="home-tile__go">Start run</span>
            </Link>
          </li>
          <li>
            <Link className="home-tile home-tile--cpu" to="/play/cpu">
              <div className="home-tile__glow" aria-hidden="true" />
              <div className="home-tile__row">
                <span className="home-tile__icon home-tile__icon--cpu" aria-hidden="true" />
                <div>
                  <p className="home-tile__kicker">Vs CPU</p>
                  <h3 className="home-tile__name">Battle the machine</h3>
                </div>
              </div>
              <p className="home-tile__desc">Same versus garbage rules; the CPU plays the other well.</p>
              <span className="home-tile__go">Enter arena</span>
            </Link>
          </li>
          <li>
            <Link className="home-tile home-tile--multi" to="/play/multi">
              <div className="home-tile__glow" aria-hidden="true" />
              <div className="home-tile__row">
                <span className="home-tile__icon home-tile__icon--multi" aria-hidden="true" />
                <div>
                  <p className="home-tile__kicker">Local</p>
                  <h3 className="home-tile__name">Tetris 99–style duel</h3>
                </div>
              </div>
              <p className="home-tile__desc">Two boards, one keyboard, attacks and defense at full volume.</p>
              <span className="home-tile__go">Pair up</span>
            </Link>
          </li>
        </ul>

        <footer className="home-foot">
          <p>
            Tweak control layouts in <Link to="/settings">Settings</Link>. Default solo: <kbd>arrows</kbd>,{" "}
            <kbd>Space</kbd> hard drop, <kbd>C</kbd> / <kbd>H</kbd> hold, <kbd>P</kbd> pause.
          </p>
        </footer>
      </div>
    </div>
  );
}
