import { Link, useLocation } from 'react-router';

export default function LoginPrompt({ action }) {
  const { pathname } = useLocation();
  return (
    <p className="rounded-lg bg-raised p-3 text-center">
      <Link to="/login" state={{ from: pathname }} className="font-semibold text-live underline">Log in</Link> to {action}.
    </p>
  );
}
