import Prediction from '../models/Prediction.js';
import User from '../models/User.js';

export const predictionRepo = {
  insert: async (doc) => (await Prediction.create(doc)).toObject(), // unique index rejects duplicates
  remove: (id) => Prediction.deleteOne({ _id: id }),
  forUser: (matchId, userId) =>
    Prediction.find({ matchId, userId }, { _id: 0, innings: 1, over: 1, bucket: 1, points: 1 })
      .sort({ innings: -1, over: -1 })
      .limit(20)
      .lean(),
  pendingOvers: async (matchId) =>
    (await Prediction.aggregate([
      { $match: { matchId, points: null } },
      { $group: { _id: { innings: '$innings', over: '$over' } } },
    ])).map((row) => row._id),
  // Filtering on points: null makes scoring idempotent, even if two calls overlap.
  award: (matchId, { innings, over }, bucket, points) =>
    Prediction.updateMany({ matchId, innings, over, bucket, points: null }, { $set: { points } }),
  leaderboard: (matchId) =>
    Prediction.aggregate([
      { $match: { matchId } },
      {
        $group: {
          _id: '$userId',
          totalPoints: { $sum: { $ifNull: ['$points', 0] } },
          correctPredictions: { $sum: { $cond: [{ $eq: ['$points', 10] }, 1, 0] } },
          predictions: { $sum: 1 },
        },
      },
      { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $sort: { totalPoints: -1, correctPredictions: -1, 'user.name': 1 } },
      { $limit: 100 },
      {
        $project: {
          _id: 0, userId: { $toString: '$_id' }, name: '$user.name',
          totalPoints: 1, correctPredictions: 1, predictions: 1,
        },
      },
    ]),
};

