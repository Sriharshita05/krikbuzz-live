import { LINEUPS } from '../utils/scoring.js';

const SYSTEM = `Write ONE short line of cricket commentary (max 20 words) for the delivery in the JSON.
Use only that data. No player or team names, no statistics, no score, no events that are not in the data.
Plain text only.`;
const NAMES = Object.values(LINEUPS).flat().flatMap((name) => name.toLowerCase().split(' '));
const MAX_IN_FLIGHT = 2;

// Rejects lines that contradict the delivery or mention things the model was never told.
export function isFaithful(line, ball) {
  const text = line.toLowerCase();
  if (line.length > 160 || line.includes('\n')) return false;
  if (NAMES.some((name) => new RegExp(`\\b${name}\\b`).test(text))) return false;
  if (/\bsix\b/.test(text) && ball.batRuns !== 6) return false;
  if (/\bfour\b|boundary/.test(text) && ![4, 6].includes(ball.batRuns)) return false;
  if (!ball.isWicket && /wicket!|\bbowled him\b|\bcaught\b|\bis out\b|\bgone!/.test(text)) return false;
  return true;
}

export function commentaryService({ generate, store, broadcast }) {
  let inFlight = 0;

  // Call without awaiting. The ball already carries fallback commentary, so any failure is harmless.
  return async function addCommentary(ball) {
    if (!generate || inFlight >= MAX_IN_FLIGHT) return;
    inFlight += 1;
    try {
      const { over, ball: number, runs, batRuns, extraType, isWicket } = ball;
      const line = await generate({
        system: SYSTEM,
        prompt: JSON.stringify({ over, ball: number, runs, batRuns, extraType, isWicket }),
      });
      if (!isFaithful(line, ball)) return;
      await store.setCommentary(ball.matchId, ball.seq, line);
      ball.commentary = line; // updates copies still queued behind a WebSocket replay
      broadcast(ball.matchId, { type: 'commentary', seq: ball.seq, commentary: line });
    } catch (err) {
      console.warn('AI commentary skipped:', err.message.slice(0, 200));
    } finally {
      inFlight -= 1;
    }
  };
}
