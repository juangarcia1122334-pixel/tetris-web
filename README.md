# Neon Tetris — full-stack demo

A Tetris-focused site with **login**, **solo marathon**, and **local multiplayer** inspired by **Tetris 99** (garbage lines, combos, back-to-back, defense) — **no server required for the battle itself**.

## Superpowers-style plan (what changed)

1. **Brainstorming — intent**
   - You wanted **multiplayer without depending on a server** for gameplay.
   - **Tetris 99** flavor = **attack garbage**, **combos**, **B2B Tetris bonus**, **line-clear defense**, fixed **target** (the other well in 1v1).

2. **Scope decision**
   - **Two wells**, **one keyboard**: Player 1 uses **WASD + Q/W + left Shift**; Player 2 uses **arrows + Enter/right Shift**.
   - **All versus logic runs in the browser** (shared refs for incoming garbage).
   - **Server (optional)** is only for **register / login / session** (`/api/*`). Multiplayer mode works offline once you are logged in… actually login still calls the API — see below.

3. **Verification (run locally)**

   - Install [Node.js LTS](https://nodejs.org/) so `npm` is available.
   - **Auth API:** from `tetris-web/server`: `npm install` then `npm run dev`.
   - **Client:** from `tetris-web/client`: `npm install` then `npm run dev`.
   - Open `http://localhost:5173` → Multiplayer → play on **one keyboard** with two wells.
   - **Online 1v1:** start the server (WebSocket on the same port as the API). Menu → **Online** → one player **Create room**, share the 6-character code, other player **Join**. Same garbage rules as local; opponent’s well is synced over the network (~10/s).

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` (root) | Runs API + Vite together (requires root `npm install` for `concurrently`) |
| `npm run dev --workspace server` | Auth API only |
| `npm run dev --workspace client` | Client only |

## Environment

- **Server:** `PORT` (default `3001`), `CLIENT_ORIGIN` (default `http://localhost:5173`), `JWT_SECRET` for production.
- **Client:** Vite proxies `/api` and `/ws` to the server in dev.

## Controls

- **Solo:** arrows, **Space** hard drop, **P** pause.
- **Local battle:** see on-screen legend; **Esc** pauses **both** wells; match auto-pauses when someone wins.
