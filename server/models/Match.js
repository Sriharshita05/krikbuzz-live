import mongoose from 'mongoose';

// The score is not stored here: the latest Ball holds it, so the two can never disagree.
const matchSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, unique: true },
    team1: { type: String, required: true },
    team2: { type: String, required: true },
    status: { type: String, enum: ['upcoming', 'live', 'completed'], default: 'live' },
  },
  { timestamps: true }
);

export default mongoose.model('Match', matchSchema);
