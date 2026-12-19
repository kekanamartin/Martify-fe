import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';

/** 404 (Stitch "Error states"). The 500 state lives in components/layout/RouteError.jsx. */
export default function NotFoundPage() {
  usePageTitle('Page not found');
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-lg sm:px-xl py-2xl lg:py-3xl">
      <section className="rounded-md bg-muted text-on-muted p-xl sm:p-3xl text-center border border-border animate-rise-in">
        <span className="inline-flex items-center rounded-full bg-surface text-primary px-md py-xs font-label text-label mb-md tabular-nums">Error 404</span>
        <h1 className="font-display text-hero-display-mobile sm:text-hero-display mb-md">We couldn&apos;t find that page</h1>
        <p className="font-body text-body text-logo-slate max-w-lg mx-auto mb-xl">The product or vendor link may have moved or expired. Try a search or head back home.</p>
        <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`); }} className="flex gap-sm max-w-md mx-auto mb-xl" role="search">
          <label htmlFor="nf-q" className="sr-only">Search Martify</label>
          <div className="relative flex-1">
            <Icon name="search" className="absolute left-md top-1/2 -translate-y-1/2 text-title-md text-logo-slate" />
            <input id="nf-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="w-full rounded-full border border-border bg-surface pl-[44px] pr-lg py-sm font-body text-body-sm focus:border-primary focus:ring-0" />
          </div>
          <Button type="submit">Search</Button>
        </form>
        <div className="flex flex-wrap items-center justify-center gap-md">
          <Button to="/">Back to Martify home</Button>
          <Button variant="secondary" to="/shop">Browse all products</Button>
        </div>
      </section>
    </main>
  );
}
