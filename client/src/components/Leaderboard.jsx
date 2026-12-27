import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../services/api.js';
import { Empty, ErrorNote, Loading } from './Feedback.jsx';

const MEDALS = { 1: 'bg-extra text-night', 2: 'bg-ink/80 text-night', 3: 'bg-[#d9955b] text-night' };

export default function Leaderboard({ matchId, scored }) {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    api.get(`/matches/${matchId}/leaderboard`)
      .then((r) => { setRows(r.data.leaderboard); setError(''); })
      .catch((e) => setError(errorMessage(e)));
  }, [matchId, scored, attempt]);

  if (error) return <ErrorNote onRetry={() => setAttempt((n) => n + 1)}>{error}</ErrorNote>;
  if (!rows) return <Loading />;
  if (!rows.length) return <Empty>No predictions yet. Make the first one.</Empty>;
  return (
    <table className="w-full text-left">
      <caption className="sr-only">Prediction leaderboard</caption>
      <thead className="text-sm text-muted">
        <tr><th scope="col" className="py-1">Rank</th><th scope="col">Fan</th><th scope="col" className="text-right">Correct</th><th scope="col" className="text-right">Points</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.userId} className={`border-t border-line ${r.userId === user?.id ? 'bg-live/10' : ''}`}>
            <td className="py-2"><span className={`grid size-7 place-items-center rounded-full font-score font-bold ${MEDALS[r.rank] ?? 'bg-raised'}`}>{r.rank}</span></td>
            <td className="max-w-32 truncate">{r.name}{r.userId === user?.id && ' (you)'}</td>
            <td className="text-right tabular-nums">{r.correctPredictions} of {r.predictions}</td>
            <td className="text-right font-score text-xl font-bold tabular-nums">{r.totalPoints}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
