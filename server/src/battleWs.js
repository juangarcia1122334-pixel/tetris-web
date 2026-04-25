const WS_OPEN = 1;

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function genCode() {
  let s = "";
  for (let i = 0; i < 6; i++) {
    s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return s;
}

/**
 * In-memory 1v1 rooms: relay JSON messages between the two websockets.
 * Client sends: create_room, join_room, garbage, sync, game_over.
 */
export function attachBattleWss(wss) {
  /** @type {Map<string, { p1: import('ws')|null, p2: import('ws')|null }>} */
  const rooms = new Map();

  function findRoomBySocket(ws) {
    for (const [code, room] of rooms) {
      if (room.p1 === ws) return { code, room, role: "p1" };
      if (room.p2 === ws) return { code, room, role: "p2" };
    }
    return null;
  }

  function removeFromRoom(ws) {
    const found = findRoomBySocket(ws);
    if (!found) return;
    const { code, room } = found;
    if (room.p1 === ws) room.p1 = null;
    if (room.p2 === ws) room.p2 = null;
    const other = room.p1 || room.p2;
    if (other && other.readyState === WS_OPEN) {
      try {
        other.send(JSON.stringify({ type: "peer_left" }));
      } catch {
        // ignore
      }
    }
    if (!room.p1 && !room.p2) rooms.delete(code);
  }

  function sendJson(ws, obj) {
    if (ws && ws.readyState === WS_OPEN) {
      try {
        ws.send(JSON.stringify(obj));
      } catch {
        // ignore
      }
    }
  }

  wss.on("connection", (ws) => {
    const user = ws.user;
    if (!user?.userId) {
      ws.close(4001, "Unauthorized");
      return;
    }

    ws.on("message", (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      const t = msg?.type;
      if (!t || typeof t !== "string") return;

      if (t === "create_room") {
        if (findRoomBySocket(ws)) {
          return sendJson(ws, { type: "error", error: "Already in a room" });
        }
        let code;
        let guard = 0;
        do {
          code = genCode();
          guard++;
        } while (rooms.has(code) && guard < 200);
        if (rooms.has(code)) {
          return sendJson(ws, { type: "error", error: "Could not create room" });
        }
        rooms.set(code, { p1: ws, p2: null });
        return sendJson(ws, { type: "room_created", code });
      }

      if (t === "join_room") {
        if (findRoomBySocket(ws)) {
          return sendJson(ws, { type: "error", error: "Already in a room" });
        }
        const code = String(msg.code || "")
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "");
        if (code.length !== 6) {
          return sendJson(ws, { type: "error", error: "Invalid code" });
        }
        const room = rooms.get(code);
        if (!room?.p1) {
          return sendJson(ws, { type: "error", error: "Room not found" });
        }
        if (room.p2) {
          return sendJson(ws, { type: "error", error: "Room full" });
        }
        room.p2 = ws;

        const p1name = room.p1.user?.username || "Player 1";
        const p2name = user.username || "Player 2";

        sendJson(room.p1, {
          type: "match_ready",
          code,
          role: "p1",
          you: p1name,
          opponent: p2name,
        });
        sendJson(ws, {
          type: "match_ready",
          code,
          role: "p2",
          you: p2name,
          opponent: p1name,
        });
        return;
      }

      if (t === "garbage" || t === "sync" || t === "game_over") {
        const found = findRoomBySocket(ws);
        if (!found) {
          return sendJson(ws, { type: "error", error: "Not in a room" });
        }
        const { room, role } = found;
        const peer = role === "p1" ? room.p2 : room.p1;
        if (!peer || peer.readyState !== WS_OPEN) return;

        if (t === "garbage") {
          const n = Math.floor(Number(msg.lines));
          if (n < 0 || n > 20) return;
          return sendJson(peer, { type: "garbage", lines: n });
        }
        if (t === "game_over") {
          return sendJson(peer, { type: "opponent_game_over" });
        }
        if (t === "sync" && msg.payload && typeof msg.payload === "object") {
          return sendJson(peer, { type: "sync", payload: msg.payload });
        }
      }

      if (t === "leave_room") {
        removeFromRoom(ws);
      }
    });

    ws.on("close", () => {
      removeFromRoom(ws);
    });
  });
}
