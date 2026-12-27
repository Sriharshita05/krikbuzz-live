import Match from '../models/Match.js';

// Upsert: safe to run on every restart without creating duplicates or resetting the score.
export const ensureDemoMatch = () =>
  Match.updateOne(
    { matchId: 'demo' },
    { $setOnInsert: { team1: 'India', team2: 'Australia', status: 'live' } },
    { upsert: true }
  );
