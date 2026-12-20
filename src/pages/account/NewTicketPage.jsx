import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import { settings } from '../../data/mockSettings';
import { shopApi } from '../../services/shopApi';
import { useToast } from '../../context/ToastContext';

/** Account › New support ticket. The category list and the order list come from the API. */
export default function NewTicketPage() {
  usePageTitle('New Ticket');
  const { state } = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const categories = settings.supportCategories ?? ['Order and delivery', 'Payment', 'Returns and refunds', 'Product question', 'Account', 'Other'];
  const { data: orders } = useAsync(() => shopApi.orders({ pageSize: 50 }), []);
  const [form, setForm] = useState({ category: categories[0], orderNumber: state?.orderNumber ?? '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const t = await shopApi.createTicket({ subject: form.subject, category: form.category, message: form.message, orderNumber: form.orderNumber || undefined });
      toast('Your ticket was sent. We will reply here.');
      navigate(`/account/tickets/${t.reference}`, { replace: true });
    } catch (err) {
      setErrors(err.fields ?? {});
      toast(err.message, { tone: 'error' });
      setSaving(false);
    }
  };

  return (
    <AccountPage title="New support ticket" crumbs={[{ label: 'Support Tickets', to: '/account/tickets' }, { label: 'New' }]}>
      <form onSubmit={submit} noValidate className="bg-surface border border-border rounded-md p-lg sm:p-xl grid grid-cols-1 sm:grid-cols-2 gap-lg">
        <Field as="select" label="Topic" value={form.category} onChange={set('category')} error={errors.category}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </Field>
        <Field as="select" label="Related order (optional)" value={form.orderNumber} onChange={set('orderNumber')} error={errors.orderNumber}>
          <option value="">Not about an order</option>
          {(orders?.items ?? []).map((o) => <option key={o.orderNumber} value={o.orderNumber}>{o.orderNumber}</option>)}
        </Field>
        <Field className="sm:col-span-2" label="Subject" value={form.subject} onChange={set('subject')} error={errors.subject} hint="3 to 140 characters." required />
        <Field className="sm:col-span-2" as="textarea" rows={6} label="How can we help?" value={form.message} onChange={set('message')} error={errors.message} hint="At least 10 characters." required />
        <div className="sm:col-span-2 flex justify-end gap-sm">
          <Button variant="secondary" to="/account/tickets">Cancel</Button>
          <Button type="submit" loading={saving}>Send ticket</Button>
        </div>
      </form>
    </AccountPage>
  );
}
