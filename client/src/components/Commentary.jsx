import { useState } from 'react';
import { errorMessage } from '../services/api.js';
import BallChip from './BallChip.jsx';
import { Empty, ErrorNote } from './Feedback.jsx';

export default function Commentary({ balls, commentary, loadEarlier }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const more = async () => {
    setBusy(true);
    setError('');
    try { await loadEarlier(); } catch (err) { setError(errorMessage(err)); }
    setBusy(false);
  };

  if (!balls.length) return <Empty>No balls yet. They appear here as they are bowled.</Empty>;
  return (
    <>
      <ol aria-label="Ball by ball, newest first" className="divide-y divide-line">
        {[...balls].reverse().map((b) => (
          <li key={b.seq} className="flex gap-3 py-3">
            <BallChip ball={b} />
            <div className="min-w-0">
              <p>{commentary[b.seq] ?? b.commentary}</p>
              <p className="text-sm text-muted">{b.over}.{b.ball}, {b.batter}{b.innings > 1 && `, innings ${b.innings}`}</p>
            </div>
          </li>
        ))}
      </ol>
      <ErrorNote>{error}</ErrorNote>
      {balls[0].seq > 1 && (
        <button type="button" onClick={more} disabled={busy} className="btn-ghost mt-3 w-full">
          {busy ? 'Loading' : 'Load earlier balls'}
        </button>
      )}
    </>
  );
}
