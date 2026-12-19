import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Rating from '../../components/ui/Rating';
import StarInput from '../../components/ui/StarInput';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getMyReviews, submitReview } from '../../services/accountApi';
import { productById } from '../../data/mockProducts';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

/** Account › My reviews (Stitch "My Reviews"). Only verified buyers can review. */
export default function MyReviewsPage() {
  usePageTitle('My Reviews');
  const { toast } = useToast();
  const { data, loading, reload } = useAsync(() => getMyReviews(), []);
  const [writing, setWriting] = useState(null);
  const [form, setForm] = useState({ rating: 0, title: '', body: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const start = (item) => { setWriting(item); setForm({ rating: 0, title: '', body: '' }); setError(''); };
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await submitReview({ productId: writing.productId, orderId: writing.orderId, ...form });
      toast('Thanks! Your review will appear once it has been checked.');
      setWriting(null);
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AccountPage title="My reviews" description="Help other shoppers by reviewing products you've received.">
      {loading || !data ? (
        <div className="space-y-md"><Skeleton className="h-24" /><Skeleton className="h-32" /></div>
      ) : (
        <>
          <section>
            <h2 className="font-title text-title-md text-on-surface mb-md">Awaiting your review ({data.awaiting.length})</h2>
            {data.awaiting.length === 0 ? (
              <p className="font-body text-body-sm text-logo-slate">You've reviewed everything you've received. Thank you!</p>
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-md">
                {data.awaiting.map((it, i) => (
                  <li key={it.productId} className="stagger-item flex items-center gap-md bg-surface border border-border rounded-md p-lg" style={{ '--i': i }}>
                    <img src={productById[it.productId]?.images[0]} alt="" className="w-16 h-16 rounded object-cover bg-muted shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-body-medium text-on-surface truncate">{it.name}</p>
                      <p className="font-label text-label text-logo-slate">Received {formatDate(it.receivedAt)} · Verified purchase</p>
                    </div>
                    <Button size="sm" onClick={() => start(it)}>Review</Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="font-title text-title-md text-on-surface mb-md">Your reviews ({data.published.length})</h2>
            {data.published.length === 0 ? (
              <EmptyState icon="rate_review" title="No reviews yet" />
            ) : (
              <ul className="space-y-md">
                {data.published.map((r) => {
                  const p = productById[r.productId];
                  return (
                    <li key={r.id} className="bg-surface border border-border rounded-md p-lg sm:p-xl flex gap-md">
                      <img src={p?.images[0]} alt="" className="w-16 h-16 rounded object-cover bg-muted shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-sm">
                          <Link to={`/product/${r.productId}`} className="font-body text-body-medium text-on-surface hover:text-primary">{p?.name}</Link>
                          <StatusBadge status={r.status} size="sm" />
                        </div>
                        <div className="flex flex-wrap items-center gap-sm mt-xs font-label text-label text-logo-slate">
                          <Rating value={r.rating} showStars /> <span>· {formatDate(r.publishedAt)}</span>{r.helpful > 0 && <span>· {r.helpful} found this helpful</span>}
                        </div>
                        {r.title && <p className="font-body text-body-medium text-on-surface mt-sm">{r.title}</p>}
                        <p className="font-body text-body-sm text-logo-slate mt-xs">{r.body}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <Modal open={Boolean(writing)} onClose={() => setWriting(null)} title={writing ? `Review ${writing.name}` : 'Write a review'}>
        <form onSubmit={submit} noValidate className="space-y-lg">
          <StarInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
          <Field label="Headline (optional)" maxLength={80} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          <Field as="textarea" rows={5} label="Your review" hint={`${form.body.trim().length}/20 characters minimum`} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} />
          {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
          <div className="flex justify-end gap-sm">
            <Button variant="ghost" onClick={() => setWriting(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Submit review</Button>
          </div>
        </form>
      </Modal>
    </AccountPage>
  );
}
