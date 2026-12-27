import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Empty, ErrorNote, Loading } from '../components/Feedback.jsx';
import { PredictionList } from '../components/Predictions.jsx';
import { api, errorMessage } from '../services/api.js';

export default function MyPredictions() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/matches/demo/predictions/me').then((r) => setRows(r.data.predictions)).catch((e) => setError(errorMessage(e)));
  }, []);

  return (
    <div className="panel mx-auto max-w-xl">
      <h1 className="font-score text-3xl font-bold">My predictions</h1>
      <p className="text-muted">Your 20 most recent, India vs Australia.</p>
      <div className="mt-3">
        <ErrorNote>{error}</ErrorNote>
        {!rows && !error && <Loading />}
        {rows?.length === 0 && <Empty>No predictions yet.</Empty>}
        {rows?.length > 0 && <PredictionList rows={rows} />}
      </div>
      <Link to="/match/demo" className="btn-primary mt-4 w-full">Predict the next over</Link>
    </div>
  );
}
