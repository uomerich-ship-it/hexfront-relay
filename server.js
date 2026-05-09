/**
 * Minimal anonymous relay — forwards move envelopes between two sockets.
 * No persistence, no accounts. Deploy to Render/Railway/Fly.io (set PORT).
 */
const http = require('http');
const { WebSocketServer } = require('ws');

const rooms = new Map(); // code -> { a: ws, b: ws }

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

function safeSend(ws, obj) {
  try {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
  } catch (_) {}
}

const server = http.createServer((_, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('HexFront relay\n');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws._room = null;
  ws._role = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    const kind = msg.kind;
    if (kind === 'create') {
      let code = randomCode();
      while (rooms.has(code)) code = randomCode();
      rooms.set(code, { a: ws });
      ws._room = code;
      ws._role = 'a';
      safeSend(ws, { kind: 'created', code });
      return;
    }
    if (kind === 'join') {
      const code = String(msg.code || '').toUpperCase();
      const r = rooms.get(code);
      if (!r || r.a == null || r.b != null) {
        safeSend(ws, { kind: 'error', text: 'room_unavailable' });
        return;
      }
      r.b = ws;
      ws._room = code;
      ws._role = 'b';
      safeSend(ws, { kind: 'joined' });
      safeSend(r.a, { kind: 'peerJoined' });
      return;
    }
    if (kind === 'move') {
      const room = ws._room;
      if (!room) return;
      const r = rooms.get(room);
      if (!r) return;
      const peer = ws === r.a ? r.b : r.a;
      if (peer) safeSend(peer, msg);
    }
  });

  ws.on('close', () => {
    const room = ws._room;
    if (!room) return;
    const r = rooms.get(room);
    if (!r) return;
    const peer = ws === r.a ? r.b : r.a;
    if (peer) safeSend(peer, { kind: 'peerLeft' });
    rooms.delete(room);
  });
});

const port = process.env.PORT || 8080;
server.listen(port, () => {
  console.log(`HexFront relay on ${port}`);
});
