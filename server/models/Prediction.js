import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    bucket: { type: String, enum: ['0-5', '6-10', '11+'], required: true },
    points: { type: Number, default: null }, // null until the over is scored
  },
  { timestamps: true }
);

// The database itself rejects a second prediction, even for simultaneous requests.
predictionSchema.index({ matchId: 1, userId: 1, innings: 1, over: 1 }, { unique: true });

export default mongoose.model('Prediction', predictionSchema);
