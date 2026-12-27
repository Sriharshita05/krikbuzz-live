import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { ErrorNote } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../services/api.js';

export default function AuthPage({ mode }) {
  const signup = mode === 'signup';
  const { user, authenticate } = useAuth();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to={location.state?.from ?? '/match/demo'} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authenticate(mode, Object.fromEntries(new FormData(event.target)));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const fields = [
    ...(signup ? [{ name: 'name', label: 'Name', autoComplete: 'name', maxLength: 50 }] : []),
    { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
    { name: 'password', label: 'Password', type: 'password', autoComplete: signup ? 'new-password' : 'current-password', ...(signup && { minLength: 8, maxLength: 72 }) },
  ];

  return (
    <div className="panel mx-auto max-w-sm">
      <h1 className="font-score text-3xl font-bold">{signup ? 'Create your account' : 'Log in'}</h1>
      <form key={mode} onSubmit={submit} className="mt-4 space-y-3">
        {fields.map(({ label, ...props }) => (
          <label key={props.name} className="block">
            <span className="mb-1 block font-semibold">{label}</span>
            <input className="field" required {...props} />
          </label>
        ))}
        {signup && <p className="text-sm text-muted">Use at least 8 characters for your password.</p>}
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Please wait' : signup ? 'Sign up' : 'Log in'}</button>
      </form>
      <p className="mt-4 text-center text-muted">
        {signup ? 'Already have an account? ' : 'New here? '}
        <Link to={signup ? '/login' : '/signup'} state={location.state} className="font-semibold text-live underline">{signup ? 'Log in' : 'Sign up'}</Link>
      </p>
    </div>
  );
}
