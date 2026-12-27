import Match from '../models/Match.js';
import { toPublicBall } from '../services/ballStore.js';
import { HttpError } from '../utils/HttpError.js';
import { scoreboard } from '../utils/scoring.js';

const PAGE = 1000;

export function matchController({ store, simulator }) {
  const findOr404 = async (matchId) => {
    const match = await store.findMatch(matchId);
    if (!match) throw new HttpError(404, 'Match not found');
    return match;
  };

  const summary = async (match) => ({
    id: match.matchId,
    team1: match.team1,
    team2: match.team2,
    status: match.status,
    score: scoreboard(await store.latest(match.matchId)),
  });

  return {
    list: async (req, res) => {
      const matches = await Match.find().lean();
      res.json({ matches: await Promise.all(matches.map(summary)) });
    },
    get: async (req, res) => res.json({ match: await summary(await findOr404(req.params.id)) }),
    balls: async (req, res) => {
      const since = Number(req.query.since ?? 0);
      if (!Number.isSafeInteger(since) || since < 0) throw new HttpError(400, 'since must be a non-negative integer');
      await findOr404(req.params.id);
      const rows = await store.since(req.params.id, since, PAGE + 1);
      res.json({ balls: rows.slice(0, PAGE).map(toPublicBall), hasMore: rows.length > PAGE });
    },
    simulate: async (req, res) => {
      await findOr404(req.params.id);
      if (req.params.id !== simulator.matchId) throw new HttpError(400, 'Only the demo match can be simulated');
      const action = req.body?.action ?? 'start';
      if (!['start', 'stop'].includes(action)) throw new HttpError(400, 'action must be "start" or "stop"');
      const changed = action === 'start' ? simulator.start() : simulator.stop();
      res.json({ running: simulator.running, changed });
    },
  };
}
