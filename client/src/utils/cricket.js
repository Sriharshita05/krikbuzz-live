// Mirrors the server rules so the screen can update the moment a ball arrives.
export const BUCKETS = ['0-5', '6-10', '11+'];
export const bucketLabel = (b) => `${b.replace('-', '–')} runs`;

export const formatOvers = (legal) => `${Math.floor(legal / 6)}.${legal % 6}`;
export const runRate = (runs, legal) => (legal ? ((runs * 6) / legal).toFixed(2) : '0.00');

export function nextOver(latest) {
  if (!latest) return { innings: 1, over: 0 };
  const { legalBalls, wickets } = latest.score;
  if (legalBalls >= 120 || wickets >= 10 || latest.over >= 19) return { innings: latest.innings + 1, over: 0 };
  return { innings: latest.innings, over: latest.over + 1 };
}

export function ballStyle(ball) {
  if (ball.isWicket) return { label: 'W', name: 'wicket', className: 'bg-out text-night' };
  if (ball.extraType) {
    const wide = ball.extraType === 'wide';
    return { label: wide ? 'Wd' : `Nb${ball.batRuns || ''}`, name: wide ? 'wide' : 'no-ball', className: 'bg-extra text-night' };
  }
  if (ball.batRuns === 6) return { label: '6', name: 'six', className: 'bg-six text-night' };
  if (ball.batRuns === 4) return { label: '4', name: 'four', className: 'bg-four text-night' };
  return { label: String(ball.runs), name: `${ball.runs} runs`, className: 'bg-raised text-ink' };
}
