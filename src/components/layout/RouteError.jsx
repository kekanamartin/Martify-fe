import { Link, useRouteError } from 'react-router-dom';

/** Shown when a page throws while rendering or fails to load (e.g. offline chunk). */
export default function RouteError() {
  const error = useRouteError();
  console.error(error);
  return (
    <main className="min-h-screen flex items-center justify-center px-xl bg-muted">
      <div className="max-w-md text-center space-y-lg">
        <h1 className="font-display text-section-display text-on-surface">Something went wrong</h1>
        <p className="font-body text-body text-logo-slate">This page could not be shown. Check your connection and try again.</p>
        <div className="flex justify-center gap-md">
          <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-primary text-on-primary px-xl py-sm font-body text-body-medium hover:bg-secondary">Reload</button>
          <Link to="/" className="rounded-xl border border-secondary text-secondary px-xl py-sm font-body text-body-medium hover:bg-surface">Go home</Link>
        </div>
      </div>
    </main>
  );
}
