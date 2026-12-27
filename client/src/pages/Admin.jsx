import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { ErrorNote } from '../components/Feedback.jsx';
import { api, errorMessage } from '../services/api.js';

export default function Admin() {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const control = async (action) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.post('/matches/demo/simulate', { action });
      setMessage(`Simulator is ${data.running ? 'running' : 'stopped'}${data.changed ? '' : ' (no change)'}.`);
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <div className="panel mx-auto max-w-sm space-y-3">
      <h1 className="font-score text-3xl font-bold">Simulator control</h1>
      <p className="text-muted">Stopping the simulator pauses the match for every fan.</p>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => control('start')} className="btn-primary flex-1"><Play className="size-4" aria-hidden="true" /> Start</button>
        <button type="button" disabled={busy} onClick={() => control('stop')} className="btn-ghost flex-1"><Pause className="size-4" aria-hidden="true" /> Stop</button>
      </div>
      <p role="status" className="text-live">{message}</p>
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}
