import { BALLS_PER_OVER, isOverComplete, scoreboard } from '../utils/scoring.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const sum = (balls, pick) => balls.reduce((total, b) => total + pick(b), 0);

// Every number is calculated here. Each fact is a finished sentence that can be shown to a fan as it is.
export function buildFacts(balls) {
  if (!balls.length) return { score: 'No balls have been bowled yet.' };

  const board = scoreboard(balls.at(-1));
  const batters = new Map();
  for (const b of balls) {
    const row = batters.get(b.batter) ?? { runs: 0, faced: 0 };
    row.runs += b.batRuns;
    if (b.extraType !== 'wide') row.faced += 1;
    batters.set(b.batter, row);
  }
  const best = Math.max(...[...batters.values()].map((r) => r.runs));
  const top = [...batters].filter(([, r]) => r.runs === best)
    .map(([name, r]) => `${name} (${plural(r.runs, 'run')} off ${plural(r.faced, 'ball')})`);

  const overRuns = (over) => sum(balls.filter((b) => b.over === over), (b) => b.runs);
  const last = balls.at(-1);
  const completed = isOverComplete(last) ? last.over : last.over - 1;

  const facts = {
    score: `${board.battingTeam} are ${board.runs}/${board.wickets} after ${board.overs} overs (innings ${board.innings}).`,
    wickets: `${plural(board.wickets, 'wicket')} ${board.wickets === 1 ? 'has' : 'have'} fallen in this innings.`,
    legal_balls: `${plural(board.legalBalls, 'legal ball')} ${board.legalBalls === 1 ? 'has' : 'have'} been bowled in this innings (${board.overs} overs).`,
    run_rate: `The current run rate is ${board.runRate.toFixed(2)} runs per over.`,
    top_scorer: `The top scorer in this innings is ${top.join(' and ')}.`,
    previous_over: completed >= 0
      ? `${plural(overRuns(completed), 'run')} came from the previous completed over (over ${completed + 1}).`
      : 'No over has been completed in this innings yet.',
    boundaries: `This innings has ${plural(balls.filter((b) => b.batRuns === 4).length, 'four')} and ${balls.filter((b) => b.batRuns === 6).length} sixes.`,
    extras: `Extras in this innings: ${sum(balls, (b) => b.runs - b.batRuns)}.`,
  };
  if (!isOverComplete(last)) {
    facts.current_over = `${plural(overRuns(last.over), 'run')} so far in over ${last.over + 1}, with ${board.legalBalls % BALLS_PER_OVER} legal balls bowled.`;
  }
  [...batters].forEach(([name, r], i) => {
    facts[`batter_${i + 1}`] = `${name} has scored ${plural(r.runs, 'run')} off ${plural(r.faced, 'ball')}.`;
  });
  return facts;
}
