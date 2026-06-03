# Multi-Player Arena Shooter

A real-time, browser-based arena shooter for 2-4 players. Each player joins from
their own browser, moves around a shared arena, shoots opponents, grabs
power-ups, and competes for the highest score before the timer runs out.

Rendering is **DOM-only**. The game does not use `<canvas>`; players,
projectiles, walls, power-ups, overlays, and HUD elements are regular DOM nodes.

## Features

- 2-4 player multiplayer arena matches
- Unique player names and lobby list
- Lead-player start and restart flow
- Server-authoritative movement, combat, timer, scoring, and power-ups
- Real-time snapshots over WebSockets
- Keyboard movement and shooting
- Health, lives, score, elimination, winner display
- Pause, resume, quit, disconnect cleanup, and low-player lobby fallback
- Obstacles/walls and projectile collision
- Power-ups: speed, bullet, and ghost
- Sound effects using the Web Audio API

## Gameplay

Players join the lobby with unique names. The first active player becomes the
lead. Once 2-4 players are connected, the lead can start the match.

During the match, players move through the arena, shoot opponents, avoid walls,
collect power-ups, and try to earn the highest score. Hits reduce health; losing
all health costs a life and respawns the player. When lives reach zero, the
player is eliminated. The game ends when the timer reaches zero or too few
combatants remain.

After a valid finished match, the lead can use **play again** if 2-4 players are
still connected. If fewer than 2 active players remain, the game returns to the
lobby/waiting state.

## Controls

| Action       | Keys                                                |
| ------------ | --------------------------------------------------- |
| Move         | Arrow keys or `W A S D`                             |
| Shoot        | `Space` (fires toward your last movement direction) |
| Pause/Resume | Buttons in the top bar                              |
| Quit         | Button in the top bar                               |

## Monorepo layout

- `apps/client` — Vanilla JS, DOM-only client (served with Vite)
- `apps/server` — Node.js + `ws` WebSocket game server (authoritative simulation)
- `packages/shared` — Shared protocol + game config

## Architecture

### Server Responsibilities

The server owns gameplay state. Clients send intent, not final positions or
game outcomes. The server:

- assigns player slots and validates unique names
- enforces lobby capacity, lead start, restart, pause/resume, and quit rules
- simulates movement, projectiles, collision, damage, lives, score, power-ups,
  timer, elimination, and winner selection
- removes disconnected players and cleans up stale projectiles/power-ups
- broadcasts snapshots to keep all clients synchronized

### Client Responsibilities

The client is a renderer and input sender. It:

- captures keyboard intent and action requests
- sends WebSocket messages such as `join`, `start`, `input`, `shoot`, `pause`,
  `resume`, `quit`, and `restart`
- renders the latest server snapshot using DOM nodes
- shows lobby, HUD, timer, notifications, pause overlay, winner overlay, and
  play-again availability
- smooths the visible countdown locally from the latest server timer snapshot

## WebSocket Flow

The browser connects to `/ws` on the same host that serves the client. In local
development, Vite proxies `/ws` to the backend server at `ws://localhost:8080`.
This keeps local and ngrok/public testing on one browser URL.

Common message flow:

1. Client sends `join` with a requested name.
2. Server validates the name and replies with `welcome`.
3. Server broadcasts lobby state with active players, lead, and `canStart`.
4. Lead sends `start`.
5. Clients send repeated `input` messages and one-shot `shoot` actions.
6. Server simulates the world and broadcasts `snapshot` messages.
7. Pause/resume/quit/restart remain server-authoritative requests.

Snapshots include render-safe state: phase, timer, players, projectiles,
power-ups, winner, notifications, lead id, and restart eligibility.

## Requirements

- Node.js 18+
- npm

## Setup

```bash
npm install
```

## Running Locally

Start the server and client together:

```bash
npm run dev:all
```

- Client: http://localhost:5173
- Game server: proxied through `ws://localhost:5173/ws`
- Local backend WebSocket server: `ws://localhost:8080`

Or run them separately:

```bash
npm run dev:server   # WebSocket server on :8080
npm run dev:client   # Vite client on :5173
```

The server port can be changed with the `PORT` env var:

```bash
PORT=9000 npm run dev:server
```

Build the client:

```bash
npm run build
```

## Public URL / ngrok Testing

If you do not already have ngrok on your computer, install it first and create
an ngrok account. After signing in, copy your authtoken from the ngrok dashboard
and run:

```bash
ngrok config add-authtoken YOUR_AUTHTOKEN_HERE
```

To test from separate computers outside the local network, expose the Vite
client port. The client will still connect to `/ws` on the same public host, and
Vite will proxy WebSocket traffic to the local backend.

In one terminal:

```bash
npm run dev:all
```

In another terminal:

```bash
ngrok http 5173
```

Share the `https://...ngrok...` forwarding URL with other players. Do not share
`localhost` or the raw `:8080` WebSocket URL; those only work on the host
machine.

If ngrok is installed and authenticated, this shortcut also starts the tunnel:

```bash
npm run dev:public
```

## Known Limitations and Design Decisions

- The server must be running for the game to work; opening `index.html` directly
  is not enough.
- Start/restart requires 2-4 active players.
- Winner selection is score-based; ties use the current server iteration order.
- Collision uses simple axis-aligned bounding boxes.
- Sound starts only after a user interaction because browsers block autoplaying
  audio.
- There are no automated tests yet; final verification should be done manually
  with 2, 3, and 4 browser clients.

## Suggested Manual Test Checklist

- Join with 2, 3, and 4 players from separate browser tabs/devices.
- Confirm duplicate names are rejected.
- Confirm only the lead can start and restart.
- Move, shoot, hit players, lose lives, eliminate a player, and verify score.
- Pick up each power-up and verify the visible effect.
- Pause/resume/quit and confirm messages appear for all players.
- Refresh/close a tab mid-game and confirm disconnect cleanup.
- Let the timer end and confirm winner display.
- Use play again with enough players and confirm state resets.
- Drop below 2 active players and confirm the game returns to lobby/waiting.

## Team Responsibilities

The implementation is split naturally by area:

- Server/gameplay simulation: authoritative state, timer, movement, collision,
  damage, elimination, power-ups, winner logic, restart/reset, disconnect cleanup
- Client/network/UI: WebSocket client handling, input capture, DOM rendering,
  HUD/overlays, timer display, sounds, lobby controls
- Shared package: message names, arena size, projectile, wall, and power-up
  configuration
