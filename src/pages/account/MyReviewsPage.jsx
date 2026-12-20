import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Rating from '../../components/ui/Rating';
import StarInput from '../../components/ui/StarInput';
import { shopApi } from '../../services/shopApi';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

const TONE = { PENDING: 'outline', PUBLISHED: 'success', REJECTED: 'danger' };
const LABEL = { PENDING: 'Waiting for approval', PUBLISHED: 'Published', REJECTED: 'Not published' };

/** Account › My reviews: write a review for delivered items, and see the status of earlier ones. */
export default function MyReviewsPage() {
  usePageTitle('My Reviews');
  const { toast } = useToast();
  const query = useAsync(() => shopApi.myReviews(), []);
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState({ rating: 0, title: '', body: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const open = (item) => { setTarget(item); setForm({ rating: 0, title: '', body: '' }); setErrors({}); };
  const submit = async (e) => {
    e.preventDefault();
    if (!form.rating) { setErrors({ rating: 'Choose a star rating.' }); return; }
    setSaving(true);
    setErrors({});
    try {
      await shopApi.createReview({ orderItemId: target.orderItemId, ...form });
      toast('Thank you. Your review will show once it is approved.');
      setTarget(null);
      query.reload();
    } catch (err) {
      setErrors(err.fields ?? { body: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AccountPage title="My Reviews" description="You can review products after they are delivered or collected.">
      <AsyncState query={query}>
        {(data) => (
          <>
            <section>
              <h2 className="font-title text-title-md text-on-surface mb-md">Waiting for your review</h2>
              {data.awaitingReview.length === 0 ? (
                <EmptyState icon="rate_review" title="Nothing to review right now">Items you have received will appear here so you can rate them.</EmptyState>
              ) : (
                <ul className="divide-y divide-border bg-surface border border-border rounded-md">
                  {data.awaitingReview.map((it) => (
                    <li key={it.orderItemId} className="flex items-center gap-md px-lg py-md">
                      <img src={it.image} alt="" className="w-14 h-14 rounded object-cover bg-muted shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-body-medium text-on-surface truncate"><Link to={`/product/${it.productId}`} className="hover:text-primary">{it.name}</Link></p>
                        <p className="font-label text-label text-logo-slate">Order {it.orderNumber}</p>
                      </div>
                      <Button size="sm" onClick={() => open(it)}>Write a review</Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section>
              <h2 className="font-title text-title-md text-on-surface mb-md">Your reviews</h2>
              {data.items.length === 0 ? (
                <p className="font-body text-body-sm text-logo-slate">You have not written a review yet.</p>
              ) : (
                <ul className="space-y-md">
                  {data.items.map((r) => (
                    <li key={r.id} className="bg-surface border border-border rounded-md p-lg">
                      <div className="flex flex-wrap items-center justify-between gap-sm mb-xs">
                        <p className="font-title text-body-medium text-on-surface">{r.productName}</p>
                        <Badge tone={TONE[r.status]} size="sm">{LABEL[r.status]}</Badge>
                      </div>
                      <Rating value={r.rating} showStars className="mb-xs" />
                      <p className="font-title text-body-medium">{r.title}</p>
                      <p className="font-body text-body-sm text-on-surface">{r.body}</p>
                      {r.moderationNote && <p className="mt-xs font-label text-label text-error">Reason: {r.moderationNote}</p>}
                      <p className="mt-xs font-label text-label text-logo-slate">{formatDate(r.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </AsyncState>
      <Modal open={Boolean(target)} onClose={() => setTarget(null)} title={target ? `Review ${target.name}` : 'Review'} size="sm" padded={false}>
        <form onSubmit={submit} noValidate className="p-xl space-y-lg">
          <div>
            <StarInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
            {errors.rating && <p role="alert" className="font-label text-label text-error mt-xs">{errors.rating}</p>}
          </div>
          <Field label="Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={errors.title} hint="2 to 120 characters." required />
          <Field as="textarea" rows={5} label="Your review" value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} error={errors.body} hint="At least 10 characters." required />
          <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setTarget(null)}>Cancel</Button><Button type="submit" loading={saving}>Submit review</Button></div>
        </form>
      </Modal>
    </AccountPage>
  );
}
