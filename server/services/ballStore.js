import Ball from '../models/Ball.js';
import Match from '../models/Match.js';

const clean = { _id: 0, __v: 0, createdAt: 0, updatedAt: 0, crease: 0 };

// All ball queries live here, so the simulator and WebSocket hub can be tested with an in-memory store.
export const ballStore = {
  findMatch: (matchId) => Match.findOne({ matchId }).lean(),
  latest: (matchId) => Ball.findOne({ matchId }).sort({ seq: -1 }).lean(),
  since: (matchId, seq, limit) =>
    Ball.find({ matchId, seq: { $gt: seq } }, clean).sort({ seq: 1 }).limit(limit).lean(),
  overBalls: (matchId, innings, over) => Ball.find({ matchId, innings, over }).sort({ seq: 1 }).lean(),
  inningsBalls: (matchId, innings) => Ball.find({ matchId, innings }).sort({ seq: 1 }).lean(),
  setCommentary: (matchId, seq, commentary) => Ball.updateOne({ matchId, seq }, { $set: { commentary } }),
  insert: async (ball) => (await Ball.create(ball)).toObject(),
};

export function toPublicBall({ _id, __v, createdAt, updatedAt, crease, ...ball }) {
  return ball;
}
