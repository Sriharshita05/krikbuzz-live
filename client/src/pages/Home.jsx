import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Empty, ErrorNote, Loading } from '../components/Feedback.jsx';
import { api, errorMessage } from '../services/api.js';

export default function Home() {
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let timer, stopped = false;
    const load = () =>
      api.get('/matches')
        .then((r) => { if (!stopped) { setMatches(r.data.matches); setError(''); } })
        .catch((e) => !stopped && setError(errorMessage(e)))
        .finally(() => { if (!stopped) timer = setTimeout(load, 5000); });
    load();
    return () => { stopped = true; clearTimeout(timer); };
  }, [attempt]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="font-score text-4xl font-bold sm:text-5xl">Every ball, as it happens</h1>
        <p className="mt-1 text-muted">Follow the score, predict the next over and chat with other fans.</p>
      </div>
      <ErrorNote onRetry={() => setAttempt((n) => n + 1)}>{error}</ErrorNote>
      {!matches && !error && <Loading label="Loading matches. A sleeping server can take a minute." />}
      {matches?.length === 0 && <Empty>No matches available right now.</Empty>}
      {matches?.map((m) => (
        <article key={m.id} className="rounded-2xl border border-line bg-linear-to-br from-raised to-panel p-5">
          <div className="flex justify-between gap-3">
            <h2 className="text-lg font-semibold">{m.team1} vs {m.team2}</h2>
            {m.status === 'live' && (
              <p className="flex items-center gap-2 text-sm font-semibold text-live"><span className="size-2 animate-pulse rounded-full bg-live" aria-hidden="true" />Live</p>
            )}
          </div>
          <p className="mt-3 flex items-baseline gap-3">
            <span className="text-muted">{m.score.battingTeam}</span>
            <span className="font-score text-6xl font-bold tabular-nums">{m.score.runs}/{m.score.wickets}</span>
          </p>
          <p className="text-muted">{m.score.overs} overs, run rate {m.score.runRate.toFixed(2)}</p>
          <Link to={`/match/${m.id}`} className="btn-primary mt-4 w-full">View live match</Link>
        </article>
      ))}
    </div>
  );
}
