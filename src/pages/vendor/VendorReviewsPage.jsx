import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Rating from '../../components/ui/Rating';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getVendorReviews, replyToReview } from '../../services/vendorApi';
import { productById } from '../../data/mockProducts';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

/** Vendor reviews (Stitch "Ratings & Reviews"): summary, filter, public replies. */
export default function VendorReviewsPage() {
  usePageTitle('Ratings & Reviews');
  const { toast } = useToast();
  const { data, loading, reload } = useAsync(() => getVendorReviews(), []);
  const [tab, setTab] = useState('all');
  const [editing, setEditing] = useState(null);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const all = data ?? [];
  const list = all.filter((r) => tab === 'all' || (tab === 'unanswered' ? !r.reply : r.rating <= 3));
  const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;

  const startReply = (r) => { setEditing(r.id); setText(r.reply?.body ?? ''); setErr(''); };
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await replyToReview(editing, text);
      toast('Reply posted under the review.');
      setEditing(null);
      reload();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalPage title="Ratings & reviews" description="Replies are public and appear under the customer's review.">
      {loading ? <Skeleton className="h-28" /> : (
        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-xl items-center">
          <div className="text-center sm:text-left">
            <p className="font-display text-hero-display-mobile text-on-surface tabular-nums">{avg.toFixed(1)}</p>
            <Rating value={avg} showStars />
            <p className="font-label text-label text-logo-slate mt-xs">{all.length} recent reviews</p>
          </div>
          <ul className="space-y-xs" aria-label="Rating breakdown">
            {[5, 4, 3, 2, 1].map((s) => {
              const n = all.filter((r) => r.rating === s).length;
              return (
                <li key={s} className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-sm font-label text-label">
                  <span>{s} ★</span>
                  <span className="h-2 rounded-full bg-muted overflow-hidden"><span className="block h-full bg-primary rounded-full" style={{ width: `${all.length ? (n / all.length) * 100 : 0}%` }} /></span>
                  <span className="text-right tabular-nums text-logo-slate">{n}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All' }, { value: 'unanswered', label: `Needs reply (${all.filter((r) => !r.reply).length})` }, { value: 'low', label: '3 stars or less' }]} />

      {!loading && list.length === 0 ? <EmptyState icon="reviews" title="No reviews here" /> : (
        <ul className="space-y-md">
          {list.map((r) => (
            <li key={r.id} className="bg-surface border border-border rounded-md p-lg space-y-sm">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <Rating value={r.rating} showStars />
                <p className="font-label text-label text-logo-slate">{r.customer} · {formatDate(r.at)}</p>
              </div>
              <p className="font-body text-body-medium text-on-surface">{r.title}</p>
              <p className="font-body text-body-sm text-on-surface">{r.body}</p>
              <p className="font-label text-label text-logo-slate">{productById[r.productId]?.name}</p>
              {editing === r.id ? (
                <form onSubmit={send} className="space-y-sm pt-sm animate-fade-in" noValidate>
                  <Field as="textarea" rows={3} label="Your public reply" value={text} onChange={(e) => setText(e.target.value)} error={err} maxLength={600} autoFocus />
                  <div className="flex justify-end gap-sm">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
                    <Button type="submit" size="sm" loading={busy}>Post reply</Button>
                  </div>
                </form>
              ) : r.reply ? (
                <div className="ml-md border-l-2 border-primary pl-md">
                  <p className="font-label text-label text-logo-slate">Your reply · {formatDate(r.reply.at)}</p>
                  <p className="font-body text-body-sm text-on-surface">{r.reply.body}</p>
                  <button type="button" onClick={() => startReply(r)} className="font-navigation text-navigation text-primary hover:underline">Edit reply</button>
                </div>
              ) : (
                <Button size="sm" variant="secondary" icon="reply" onClick={() => startReply(r)}>Reply</Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </PortalPage>
  );
}
