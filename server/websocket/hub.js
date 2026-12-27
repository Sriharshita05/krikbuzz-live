import { WebSocket, WebSocketServer } from 'ws';
import { toPublicBall } from '../services/ballStore.js';

const BATCH = 200;
const MAX_BUFFERED = 5 * 1024 * 1024;

const ballMessage = (ball) => JSON.stringify({ type: 'ball', seq: ball.seq, ball: toPublicBall(ball) });

export function createHub(server, { store, heartbeatMs = 30000 }) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });
  const rooms = new Map(); // matchId -> Set of sockets

  const send = (ws, data) =>
    new Promise((resolve) => (ws.readyState === WebSocket.OPEN ? ws.send(data, () => resolve()) : resolve()));

  function deliver(ws, ball) {
    if (ball.seq <= ws.lastSent) return; // already sent during replay
    ws.lastSent = ball.seq;
    send(ws, ballMessage(ball));
  }

  /*
   * Replay/live handover without gaps or duplicates:
   * 1. Join the room FIRST; live balls are held in ws.pending while replaying.
   * 2. Replay from the database until a short batch shows we have caught up.
   * 3. Flush pending balls and switch to live. No await in this step, so nothing can slip between.
   * ws.lastSent removes any ball that arrived through both routes.
   */
  async function join(ws, matchId, since) {
    ws.lastSent = since;
    ws.pending = [];
    if (!rooms.has(matchId)) rooms.set(matchId, new Set());
    rooms.get(matchId).add(ws);

    let batch;
    do {
      batch = await store.since(matchId, ws.lastSent, BATCH);
      if (ws.readyState !== WebSocket.OPEN) return;
      let flushed;
      for (const ball of batch) {
        ws.lastSent = ball.seq;
        flushed = send(ws, ballMessage(ball));
      }
      await flushed; // don't read ahead faster than the client can receive
    } while (batch.length === BATCH);

    const pending = ws.pending.sort((a, b) => a.seq - b.seq);
    ws.pending = null;
    pending.forEach((ball) => deliver(ws, ball));
  }

  wss.on('connection', async (ws, req) => {
    ws.isAlive = true;
    ws.on('pong', () => (ws.isAlive = true));
    ws.on('error', () => ws.terminate());

    const params = new URL(req.url, 'http://localhost').searchParams;
    const matchId = params.get('matchId');
    const since = Number(params.get('since') ?? 0);
    ws.on('close', () => rooms.get(matchId)?.delete(ws));

    if (!Number.isSafeInteger(since) || since < 0) return ws.close(4000, 'Invalid since');
    try {
      if (!matchId || !(await store.findMatch(matchId))) return ws.close(4004, 'Unknown match');
      if (ws.readyState === WebSocket.OPEN) await join(ws, matchId, since);
    } catch (err) {
      console.error('WebSocket replay failed:', err.message);
      ws.close(1011, 'Replay failed'); // the client reconnects with its last seq
    }
  });

  // Dead connections never answer the ping and are dropped on the next round.
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) ws.terminate();
      else {
        ws.isAlive = false;
        ws.ping();
      }
    }
  }, heartbeatMs);
  wss.on('close', () => clearInterval(heartbeat));

  return {
    publishBall(ball) {
      for (const ws of rooms.get(ball.matchId) ?? []) {
        if (ws.bufferedAmount > MAX_BUFFERED) ws.terminate();
        else if (ws.pending) ws.pending.push(ball);
        else deliver(ws, ball);
      }
    },
    // For chat and commentary updates in later phases.
    broadcast(matchId, message) {
      const data = JSON.stringify(message);
      for (const ws of rooms.get(matchId) ?? []) send(ws, data);
    },
    size: (matchId) => rooms.get(matchId)?.size ?? 0,
    close() {
      clearInterval(heartbeat);
      for (const ws of wss.clients) ws.terminate();
      return new Promise((resolve) => wss.close(resolve));
    },
  };
}
