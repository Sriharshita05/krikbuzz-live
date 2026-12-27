import { Loader2 } from 'lucide-react';

export const Loading = ({ label = 'Loading' }) => (
  <p role="status" className="flex items-center justify-center gap-2 py-8 text-muted">
    <Loader2 className="size-5 animate-spin" aria-hidden="true" /> {label}
  </p>
);

export const Empty = ({ children }) => <p className="py-8 text-center text-muted">{children}</p>;

export const ErrorNote = ({ children, onRetry }) =>
  children ? (
    <div role="alert" className="rounded-lg border border-out/50 bg-out/10 px-3 py-2 text-sm">
      {children}
      {onRetry && <button type="button" onClick={onRetry} className="ml-3 cursor-pointer font-semibold underline">Try again</button>}
    </div>
  ) : null;
