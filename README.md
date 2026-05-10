# Formula-X Socket Server

Node.js + Socket.IO multiplayer server with two-player rooms and server-authoritative car simulation.

## Run

```bash
npm install
npm start
```

## Protocol

- `room:state` — emitted on join/leave with room snapshot
- `car:input` — client -> server control input `{ thrust, steer }`
- `room:tick` — fixed-timestep authoritative state updates

## Health

`GET /health` returns `{ "status": "ok" }`.
