import { HttpError } from '../utils/HttpError.js';
import { BUCKETS, hasStarted, isOverComplete, nextOver, pointsFor } from '../utils/scoring.js';

export function predictionService({ store, repo, broadcast = () => {} }) {
  const locked = () => new HttpError(409, 'Predictions for this over are locked');

  return {
    async submit(matchId, userId, { innings, over, bucket }) {
      const target = { innings, over };
      const latest = await store.latest(matchId);
      if (hasStarted(latest, target)) throw locked();
      const open = nextOver(latest);
      if (open.innings !== innings || open.over !== over) {
        throw new HttpError(400, `Only innings ${open.innings}, over ${open.over} is open`);
      }

      let saved;
      try {
        saved = await repo.insert({ matchId, userId, innings, over, bucket });
      } catch (err) {
        if (err.code === 11000) throw new HttpError(409, 'You have already predicted this over');
        throw err;
      }
      // The over may have started while we were saving. Check again and undo if so.
      if (hasStarted(await store.latest(matchId), target)) {
        await repo.remove(saved._id);
        throw locked();
      }
      return { innings, over, bucket, points: null };
    },

    // Scores every finished over that still has unscored predictions, so a missed run heals later.
    async settle(matchId) {
      let settled = 0;
      for (const target of await repo.pendingOvers(matchId)) {
        const balls = await store.overBalls(matchId, target.innings, target.over);
        if (!balls.length || !isOverComplete(balls.at(-1))) continue;
        const runs = balls.reduce((sum, b) => sum + b.runs, 0);
        for (const bucket of BUCKETS) await repo.award(matchId, target, bucket, pointsFor(bucket, runs));
        settled += 1;
      }
      if (settled) broadcast(matchId, { type: 'leaderboard_updated' });
      return settled;
    },

    async mine(matchId, userId) {
      const latest = await store.latest(matchId);
      const rows = await repo.forUser(matchId, userId);
      const statusOf = async ({ innings, over, points }) => {
        if (points !== null) return 'scored';
        if (!hasStarted(latest, { innings, over })) return 'open';
        const movedOn = latest.innings > innings || latest.over > over;
        // "void": the innings ended before this over was ever bowled.
        return movedOn && !(await store.overBalls(matchId, innings, over)).length ? 'void' : 'locked';
      };
      return {
        nextOver: nextOver(latest),
        predictions: await Promise.all(rows.map(async (row) => ({ ...row, status: await statusOf(row) }))),
      };
    },

    async leaderboard(matchId) {
      const rows = await repo.leaderboard(matchId);
      let rank = 0;
      return rows.map((row, i) => {
        if (i === 0 || row.totalPoints !== rows[i - 1].totalPoints) rank = i + 1;
        return { rank, ...row };
      });
    },
  };
}
