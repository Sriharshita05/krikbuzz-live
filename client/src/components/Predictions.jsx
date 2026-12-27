import { CheckCircle2, Lock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../services/api.js';
import { BUCKETS, bucketLabel, nextOver } from '../utils/cricket.js';
import { ErrorNote } from './Feedback.jsx';
import LoginPrompt from './LoginPrompt.jsx';

export default function Predictions({ matchId, latest, scored }) {
  const { user } = useAuth();
  const [mine, setMine] = useState([]);
  const [choice, setChoice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const target = nextOver(latest);
  const key = `${target.innings}-${target.over}`;

  const load = useCallback(
    () => api.get(`/matches/${matchId}/predictions/me`).then((r) => setMine(r.data.predictions)).catch((e) => setError(errorMessage(e))),
    [matchId]
  );
  useEffect(() => { if (user) load(); }, [user, load, key, scored]);
  useEffect(() => { setChoice(''); setError(''); }, [key]);

  const submitted = mine.find((p) => p.innings === target.innings && p.over === target.over);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post(`/matches/${matchId}/predictions`, { ...target, bucket: choice });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <fieldset disabled={!user || Boolean(submitted) || busy}>
        <legend className="mb-2 font-semibold">How many runs in over {target.over + 1}{target.innings !== (latest?.innings ?? 1) && ` of innings ${target.innings}`}?</legend>
        <div className="grid grid-cols-3 gap-2">
          {BUCKETS.map((b) => {
            const selected = (submitted?.bucket ?? choice) === b;
            return (
              <label key={b} className={`cursor-pointer rounded-xl border p-3 text-center font-score text-2xl font-bold has-focus-visible:outline-2 has-focus-visible:outline-live ${selected ? 'border-live bg-live/15 text-live' : 'border-line hover:bg-raised'}`}>
                <input type="radio" name="bucket" value={b} checked={selected} onChange={() => setChoice(b)} className="sr-only" />
                {bucketLabel(b)}
              </label>
            );
          })}
        </div>
      </fieldset>

      {!user ? <LoginPrompt action="predict" /> : submitted ? (
        <p role="status" className="flex items-center gap-2 text-live"><CheckCircle2 className="size-5" aria-hidden="true" /> Prediction saved. Points arrive when the over ends.</p>
      ) : (
        <button type="button" onClick={submit} disabled={!choice || busy} className="btn-primary w-full">{busy ? 'Saving' : 'Save prediction'}</button>
      )}
      <ErrorNote>{error}</ErrorNote>
      <p className="flex items-center gap-2 text-sm text-muted"><Lock className="size-4" aria-hidden="true" /> Locks when the over starts. Exact: 10 points. One bucket off: 3.</p>
      {mine.length > 0 && <PredictionList rows={mine.slice(0, 5)} />}
    </div>
  );
}

const STATUS = { open: 'Open', locked: 'Locked', void: 'Over not bowled' };

export const PredictionList = ({ rows }) => (
  <ul aria-label="Your recent predictions" className="divide-y divide-line">
    {rows.map((p) => (
      <li key={`${p.innings}-${p.over}`} className="flex justify-between gap-3 py-2">
        <span>Innings {p.innings}, over {p.over + 1}: {bucketLabel(p.bucket)}</span>
        <span className={p.points ? 'font-semibold text-live' : 'text-muted'}>{p.points === null ? STATUS[p.status] : `${p.points} points`}</span>
      </li>
    ))}
  </ul>
);
