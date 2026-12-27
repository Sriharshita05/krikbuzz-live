import { HttpError } from '../utils/HttpError.js';
import { BUCKETS } from '../utils/scoring.js';

export const predictionController = (service) => ({
  create: async (req, res) => {
    const { innings, over, bucket } = req.body ?? {};
    if (!Number.isInteger(innings) || innings < 1 || !Number.isInteger(over) || over < 0) {
      throw new HttpError(400, 'innings and over must be valid integers');
    }
    if (!BUCKETS.includes(bucket)) throw new HttpError(400, `bucket must be one of ${BUCKETS.join(', ')}`);
    const prediction = await service.submit(req.params.id, req.user.id, { innings, over, bucket });
    res.status(201).json({ prediction });
  },
  mine: async (req, res) => res.json(await service.mine(req.params.id, req.user.id)),
  leaderboard: async (req, res) => res.json({ leaderboard: await service.leaderboard(req.params.id) }),
});
