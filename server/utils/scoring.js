export const BALLS_PER_OVER = 6;
export const BALLS_PER_INNINGS = 120; // T20
export const MAX_WICKETS = 10;

export const LINEUPS = {
  India: ['Rohit Sharma', 'Yashasvi Jaiswal', 'Virat Kohli', 'Suryakumar Yadav', 'Rishabh Pant', 'Hardik Pandya',
    'Ravindra Jadeja', 'Axar Patel', 'Kuldeep Yadav', 'Jasprit Bumrah', 'Arshdeep Singh'],
  Australia: ['Travis Head', 'David Warner', 'Mitchell Marsh', 'Glenn Maxwell', 'Marcus Stoinis', 'Tim David',
    'Matthew Wade', 'Pat Cummins', 'Mitchell Starc', 'Adam Zampa', 'Josh Hazlewood'],
};

// Weights add up to 100.
const OUTCOMES = [
  [32, { batRuns: 0 }],
  [31, { batRuns: 1 }],
  [9, { batRuns: 2 }],
  [11, { batRuns: 4 }],
  [6, { batRuns: 6 }],
  [5, { batRuns: 0, isWicket: true }],
  [4, { batRuns: 0, extraType: 'wide' }],
  [2, { batRuns: 1, extraType: 'noball' }],
];

export function randomOutcome(random = Math.random) {
  let roll = random() * 100;
  for (const [weight, outcome] of OUTCOMES) {
    roll -= weight;
    if (roll < 0) return outcome;
  }
  return OUTCOMES[0][1];
}

// Deterministic: also used as the fallback when AI commentary fails.
export function fallbackCommentary({ batRuns, extraType, isWicket }) {
  if (isWicket) return 'WICKET! The batter has to walk back.';
  if (extraType === 'wide') return 'Wide ball, one extra run.';
  if (extraType === 'noball') return `No-ball! One extra, plus ${batRuns} off the bat.`;
  if (batRuns === 0) return 'Dot ball.';
  if (batRuns === 4) return 'FOUR! Finds the boundary.';
  if (batRuns === 6) return 'SIX! That is huge.';
  return `${batRuns} run${batRuns > 1 ? 's' : ''} taken.`;
}

const inningsOver = (score) => score.legalBalls >= BALLS_PER_INNINGS || score.wickets >= MAX_WICKETS;

// Builds the next delivery from the previous one, which is all the state needed to resume after a restart.
export function nextBall(match, previous, outcome) {
  const newInnings = !previous || inningsOver(previous.score);
  // Innings numbers keep rising (teams alternate), so (innings, over) stays unique forever.
  const innings = !previous ? 1 : previous.innings + (newInnings ? 1 : 0);
  const battingTeam = innings % 2 === 1 ? match.team1 : match.team2;
  const before = newInnings ? { runs: 0, wickets: 0, legalBalls: 0 } : previous.score;
  let { striker, nonStriker } = newInnings ? { striker: 0, nonStriker: 1 } : previous.crease;

  const { batRuns, extraType = null, isWicket = false } = outcome;
  const isLegal = extraType === null;
  const runs = batRuns + (extraType ? 1 : 0);
  const score = {
    runs: before.runs + runs,
    wickets: before.wickets + (isWicket ? 1 : 0),
    legalBalls: before.legalBalls + (isLegal ? 1 : 0),
  };
  const batter = LINEUPS[battingTeam][striker];

  if (isWicket) striker = Math.min(score.wickets + 1, 10);
  if (batRuns % 2 === 1) [striker, nonStriker] = [nonStriker, striker];
  if (isLegal && score.legalBalls % BALLS_PER_OVER === 0) [striker, nonStriker] = [nonStriker, striker];

  return {
    matchId: match.matchId,
    seq: (previous?.seq ?? 0) + 1,
    innings,
    battingTeam,
    over: Math.floor(before.legalBalls / BALLS_PER_OVER),
    ball: (before.legalBalls % BALLS_PER_OVER) + 1,
    batter,
    batRuns,
    runs,
    extraType,
    isWicket,
    isLegal,
    commentary: fallbackCommentary({ batRuns, extraType, isWicket }),
    score,
    crease: { striker, nonStriker },
  };
}

export const formatOvers = (legalBalls) => `${Math.floor(legalBalls / BALLS_PER_OVER)}.${legalBalls % BALLS_PER_OVER}`;

export function scoreboard(latest) {
  const { runs = 0, wickets = 0, legalBalls = 0 } = latest?.score ?? {};
  return {
    innings: latest?.innings ?? 1,
    battingTeam: latest?.battingTeam ?? 'India',
    runs,
    wickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate: legalBalls ? Number(((runs * BALLS_PER_OVER) / legalBalls).toFixed(2)) : 0,
    lastSeq: latest?.seq ?? 0,
  };
}

export const BUCKETS = ['0-5', '6-10', '11+'];
const OVERS_PER_INNINGS = BALLS_PER_INNINGS / BALLS_PER_OVER;

export const bucketFor = (runs) => (runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+');

export function pointsFor(predicted, runs) {
  const distance = Math.abs(BUCKETS.indexOf(predicted) - BUCKETS.indexOf(bucketFor(runs)));
  return [10, 3, 0][distance];
}

// The only over open for predictions: the one after the over in progress (or just finished).
export function nextOver(latest) {
  if (!latest) return { innings: 1, over: 0 };
  if (inningsOver(latest.score) || latest.over >= OVERS_PER_INNINGS - 1) return { innings: latest.innings + 1, over: 0 };
  return { innings: latest.innings, over: latest.over + 1 };
}

export const hasStarted = (latest, { innings, over }) =>
  Boolean(latest) && (latest.innings > innings || (latest.innings === innings && latest.over >= over));

export const isOverComplete = (ball) =>
  (ball.isLegal && ball.score.legalBalls % BALLS_PER_OVER === 0) || inningsOver(ball.score);
