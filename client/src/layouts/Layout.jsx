import { LogOut } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

const linkClass = ({ isActive }) => `rounded-lg px-2 py-1 font-semibold ${isActive ? 'text-live' : 'text-muted hover:text-ink'}`;

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded-lg focus:bg-live focus:p-2 focus:text-night">Skip to content</a>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-score text-2xl font-bold">
            <span className="size-3 rounded-full bg-live" aria-hidden="true" />
            Krikbuzz Live
          </Link>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
            <NavLink to="/match/demo" className={linkClass}>Live match</NavLink>
            {user && <NavLink to="/my-predictions" className={linkClass}>My predictions</NavLink>}
            {user?.role === 'admin' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
            {user ? (
              <button type="button" onClick={logout} className="btn-ghost ml-2 py-1">
                <LogOut className="size-4" aria-hidden="true" /> Log out
              </button>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>Log in</NavLink>
                <Link to="/signup" className="btn-primary ml-1 py-1">Sign up</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-5"><Outlet /></main>
    </>
  );
}
