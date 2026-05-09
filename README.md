# HexFront WebSocket relay

This server only pairs two anonymous WebSocket clients by a short room code and forwards `{"kind":"move","payload":"..."}` JSON between them. It does not store moves, logs players, or require accounts.

## Run locally

```bash
cd relay-server
npm install
node server.js
```

Install dependency once:

```bash
npm init -y
npm install ws
```

## Deploy free

1. Create a **Render** Web Service or **Railway** project from this folder.
2. Set **Start command**: `node server.js`
3. Set **PORT** from the host (Render injects `PORT` automatically).
4. Enable **WebSocket** support (Render/Railway support WS on the same HTTP port).
5. Copy the public `wss://` URL into `lib/multiplayer/relay_config.dart` as `defaultRelayUrl`, or let players paste a custom URL in app settings.

## Protocol (client ↔ relay)

- Host: `{"kind":"create"}` → relay responds `{"kind":"created","code":"ABC12X"}`.
- Guest: `{"kind":"join","code":"ABC12X"}` → relay responds `{"kind":"joined"}`; host receives `{"kind":"peerJoined"}`.
- Either player: `{"kind":"move","payload":"<GameMove JSON string>"}` → relay forwards the same object to the peer.

When one socket closes, the room is removed.
