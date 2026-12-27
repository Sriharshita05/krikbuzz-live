import { formatOvers, runRate } from '../utils/cricket.js';
import BallChip from './BallChip.jsx';

const STATUS = { live: 'Live', connecting: 'Connecting', reconnecting: 'Reconnecting' };

export default function Scoreboard({ match, latest, balls, status }) {
  const score = latest?.score ?? match.score;
  const innings = latest?.innings ?? match.score.innings;
  const team = latest?.battingTeam ?? match.score.battingTeam;
  const thisOver = latest ? balls.filter((b) => b.innings === latest.innings && b.over === latest.over) : [];
  const legalLeft = 6 - thisOver.filter((b) => b.isLegal).length;
  const alert = latest?.isWicket ? 'Wicket!' : latest?.batRuns === 6 ? 'Six!' : latest?.batRuns === 4 ? 'Four!' : '';

  return (
    <section aria-label="Scorecard" className="rounded-2xl border border-line bg-linear-to-br from-raised to-panel p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">{match.team1} vs {match.team2}</h1>
        <p role="status" className={`flex items-center gap-2 text-sm font-semibold ${status === 'live' ? 'text-live' : 'text-extra'}`}>
          <span className={`size-2 rounded-full ${status === 'live' ? 'animate-pulse bg-live' : 'bg-extra'}`} aria-hidden="true" />
          {STATUS[status]}
        </p>
      </div>

      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="flex items-baseline gap-3">
          <span className="text-xl text-muted">{team}</span>
          <span className="font-score text-7xl font-bold leading-none tabular-nums sm:text-8xl">
            {score.runs}<span className="text-muted">/{score.wickets}</span>
          </span>
        </p>
        <dl className="flex gap-6 font-score">
          {[['Overs', formatOvers(score.legalBalls)], ['Run rate', runRate(score.runs, score.legalBalls)], ['Innings', innings]].map(([label, value]) => (
            <div key={label}>
              <dt className="font-sans text-sm text-muted">{label}</dt>
              <dd className="text-3xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <p className="mb-2 text-sm text-muted">{latest ? `Over ${latest.over + 1}` : 'Waiting for the first ball'}</p>
        <ol aria-label="This over" className="flex flex-wrap gap-2">
          {thisOver.map((b) => <li key={b.seq}><BallChip ball={b} /></li>)}
          {Array.from({ length: Math.max(0, legalLeft) }, (_, i) => (
            <li key={`empty-${i}`} aria-hidden="true" className="size-9 rounded-full border border-dashed border-line" />
          ))}
        </ol>
      </div>
      <p className="sr-only" aria-live="polite">{alert}</p>
    </section>
  );
}
