import { FormEvent, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function LoginPage() {
  const { user, ready, loginUser, registerUser } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!ready) {
    return (
      <div className="page page--center">
        <p className="muted">Loading session…</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") await loginUser(username, password);
      else await registerUser(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page page--center">
      <div className="card card--narrow">
        <div className="brand">
          <h1 className="brand__title">Neon Tetris</h1>
          <p className="brand__tagline">Stack lines. Chase high scores. Battle a friend.</p>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab${mode === "login" ? " tab--active" : ""}`}
            onClick={() => setMode("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`tab${mode === "register" ? " tab--active" : ""}`}
            onClick={() => setMode("register")}
          >
            Create account
          </button>
        </div>

        <form className="form" onSubmit={onSubmit}>
          <label className="field">
            <span>Username</span>
            <input
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={2}
              maxLength={24}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={4}
              required
            />
          </label>
          {error ? <p className="form__error">{error}</p> : null}
          <button className="btn btn--primary" type="submit" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Enter arcade" : "Create player"}
          </button>
        </form>

        <p className="fineprint">
          Local demo auth — passwords are hashed on the server, but use a throwaway password.
        </p>
        <Link className="link-muted" to="/">
          Back to menu (requires login)
        </Link>
      </div>
    </div>
  );
}
