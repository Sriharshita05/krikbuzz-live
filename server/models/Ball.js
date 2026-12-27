import mongoose from 'mongoose';

const scoreSchema = new mongoose.Schema({ runs: Number, wickets: Number, legalBalls: Number }, { _id: false });
const creaseSchema = new mongoose.Schema({ striker: Number, nonStriker: Number }, { _id: false });

const ballSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true },
    seq: { type: Number, required: true },
    innings: { type: Number, required: true },
    battingTeam: { type: String, required: true },
    over: { type: Number, required: true }, // 0-based
    ball: { type: Number, required: true }, // 1-6; a wide/no-ball shares it with the next legal ball
    batter: { type: String, required: true },
    runs: { type: Number, required: true }, // includes extras
    batRuns: { type: Number, required: true },
    extraType: { type: String, enum: ['wide', 'noball', null], default: null },
    isWicket: { type: Boolean, default: false },
    isLegal: { type: Boolean, default: true },
    commentary: { type: String, default: '' },
    score: { type: scoreSchema, required: true }, // innings total AFTER this ball
    crease: { type: creaseSchema, required: true }, // batting positions for the NEXT ball
  },
  { timestamps: true }
);

// One sequence number per match; also serves the "seq > since" replay query.
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, innings: 1, over: 1, seq: 1 });

export default mongoose.model('Ball', ballSchema);
