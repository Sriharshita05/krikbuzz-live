# Krikbuzz Live

A live cricket app: a simulated India vs Australia T20 match with ball-by-ball updates over native WebSockets, next-over predictions, a leaderboard, fan chat and a match assistant.

## Features
- Simulator that bowls a ball every 2.5 s, persists it, then broadcasts it
- Live scoreboard and ball-by-ball commentary with replay after reconnecting
- Next-over predictions (10 / 3 / 0 points) and leaderboard
- Chat with moderation and a 5 messages / 10 s limit
- Gemini commentary, moderation and Ask the Match, each with a non-AI fallback
- JWT auth with `fan` and `admin` roles

## Stack
React, Vite, Tailwind, React Router, Axios, Lucide / Node, Express, Mongoose, ws, JWT, bcryptjs, express-rate-limit / MongoDB Atlas / Gemini (`@google/genai`)

## Architecture
```mermaid
flowchart LR
  UI[React on Vercel] -- REST --> API[Express on Render]
  UI <-- "WebSocket /ws" --> HUB[WebSocket hub]
  SIM[Simulator] --> DB[(MongoDB Atlas)]
  SIM -- after save --> HUB
  API --> DB
  HUB -- replay --> DB
  API --> AI[Gemini]
  SIM -. async commentary .-> AI
```

## Folders
```
server/  config controllers middleware models routes services websocket simulator utils tests
client/src/  components pages layouts hooks context services utils
```

## Local setup
Needs Node 22+ and a MongoDB Atlas cluster.

```bash
cd server
npm install
cp .env.example .env     # fill in the values
npm run dev              # http://localhost:5000
```
```bash
cd client
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

## Environment variables
| Server | Meaning |
|---|---|
| `PORT` | Defaults to 5000 |
| `MONGODB_URI` | Atlas connection string, including the database name |
| `JWT_SECRET` | At least 32 characters |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Seeds one admin (password 12+ characters) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional; fallbacks are used without a key |
| `CLIENT_URL` | Exact frontend origin, for CORS |

Client: `VITE_API_URL` (server URL) and `VITE_WS_URL` (same host with `ws://` or `wss://`).

## API
| Method and path | Auth | Body or query |
|---|---|---|
| GET `/api/health` | - | |
| POST `/api/auth/signup` | - | `{email, password, name}` |
| POST `/api/auth/login` | - | `{email, password}` |
| GET `/api/auth/me` | Bearer | |
| GET `/api/matches`, `/api/matches/:id` | - | |
| GET `/api/matches/:id/balls` | - | `?since=<seq>`; up to 1000 balls, `hasMore` flags more |
| POST `/api/matches/:id/predictions` | Bearer | `{innings, over, bucket}`; `over` starts at 0 |
| GET `/api/matches/:id/predictions/me` | Bearer | |
| GET `/api/matches/:id/leaderboard` | - | |
| GET `/api/matches/:id/chat` | - | last 50 messages |
| POST `/api/matches/:id/chat` | Bearer | `{text}`; 422 abusive, 429 too fast |
| POST `/api/matches/:id/ask` | - | `{question}`; 10 per minute per IP |
| POST `/api/matches/:id/simulate` | Admin | `{action: "start" \| "stop"}` |

## WebSocket protocol
Connect to `/ws?matchId=demo&since=0`. The server sends JSON:

```
{"type":"ball","seq":1,"ball":{...}}
{"type":"commentary","seq":1,"commentary":"..."}
{"type":"chat","message":{"id","name","userId","text","createdAt"}}
{"type":"leaderboard_updated"}
```
Close codes: 4000 bad `since`, 4004 unknown match, 1011 replay failed. Ping every 30 s; silent clients are dropped.

## Simulator
One loop per server process, using chained timeouts so writes never overlap. Each ball stores the score after it, so a restart resumes from the last saved ball. Wides and no-balls add a run but not a legal ball. An innings ends at 120 legal balls or 10 wickets; innings numbers keep rising and the teams alternate.

## Reconnection
The client reconnects with backoff and sends its last `seq`. The server adds the socket to the room, holds live balls while replaying from the database, then sends the held balls, skipping any already sent.

## AI design
- **Commentary:** generated from ball data only, after broadcast, then checked before saving.
- **Moderation:** word list first, then Gemini. If Gemini is down, only the word list applies.
- **Ask the Match:** the backend computes facts as sentences; Gemini only selects which ones answer the question.

## Deployment
1. **Atlas:** create a cluster and database user; allow access from anywhere (`0.0.0.0/0`) because free Render services have no fixed IP. Use a strong password.
2. **Render** (Web Service): root directory `server`, build `npm install`, start `npm start`, health check `/api/health`. Add the server variables, except `PORT`.
3. **Vercel:** root directory `client`, framework Vite. Set `VITE_API_URL=https://<app>.onrender.com` and `VITE_WS_URL=wss://<app>.onrender.com`.
4. Set `CLIENT_URL` on Render to the Vercel URL and redeploy.

## Testing
```bash
cd server
npm test
```
Database tests use `TEST_MONGODB_URI` if set, otherwise a temporary local MongoDB. **The database given is erased.**

## Known limitations
- Designed for one server instance.
- Balls are never pruned (about 35,000 a day).
- Free Render services sleep without traffic, which pauses the match.
- Free Gemini quota is far below one request per ball, so fallback commentary will often show.
- The login token is kept in `localStorage`.
