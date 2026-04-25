import http from "http";
import express from "express";
import cors from "cors";
import { WebSocketServer } from "ws";
import { v4 as uuidv4 } from "uuid";
import { URL } from "url";
import { signToken, verifyToken, hashPassword, comparePassword } from "./auth.js";
import { usersByUsername } from "./users.js";
import { attachBattleWss } from "./battleWs.js";

const PORT = Number(process.env.PORT) || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const app = express();
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());

function authMiddleware(req, res, next) {
  const h = req.headers.authorization;
  const token = h?.startsWith("Bearer ") ? h.slice(7) : null;
  const payload = token ? verifyToken(token) : null;
  if (!payload?.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  req.user = { userId: payload.userId, username: payload.username };
  next();
}

app.post("/api/register", async (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");
  if (username.length < 2 || username.length > 24) {
    return res.status(400).json({ error: "Username must be 2–24 characters" });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: "Password must be at least 4 characters" });
  }
  if (usersByUsername.has(username.toLowerCase())) {
    return res.status(409).json({ error: "Username already taken" });
  }
  const userId = uuidv4();
  const passwordHash = await hashPassword(password);
  usersByUsername.set(username.toLowerCase(), {
    username,
    passwordHash,
    userId,
  });
  const token = signToken({ userId, username });
  return res.json({ token, user: { userId, username } });
});

app.post("/api/login", async (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");
  const row = usersByUsername.get(username.toLowerCase());
  if (!row) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const ok = await comparePassword(password, row.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const userId = row.userId;
  const token = signToken({ userId, username: row.username });
  return res.json({ token, user: { userId, username: row.username } });
});

app.get("/api/me", authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

const server = http.createServer(app);

const wss = new WebSocketServer({ noServer: true });
attachBattleWss(wss);

server.on("upgrade", (request, socket, head) => {
  let pathname;
  try {
    pathname = new URL(request.url || "/", "http://localhost").pathname;
  } catch {
    socket.destroy();
    return;
  }
  if (pathname !== "/ws/battle") {
    socket.destroy();
    return;
  }
  let token;
  try {
    const u = new URL(request.url || "/", "http://localhost");
    token = u.searchParams.get("token");
  } catch {
    socket.destroy();
    return;
  }
  const payload = token ? verifyToken(token) : null;
  if (!payload?.userId) {
    socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }
  wss.handleUpgrade(request, socket, head, (ws) => {
    ws.user = { userId: payload.userId, username: payload.username };
    wss.emit("connection", ws, request);
  });
});

server.listen(PORT, () => {
  console.log(`Tetris API + WebSocket ( /ws/battle ) on http://localhost:${PORT}`);
});
