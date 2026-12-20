import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { RefundsTable } from '../../components/finance/FinanceBits';
import { wallet } from '../../services/financeApi';
import { useToast } from '../../context/ToastContext';

/** Refund History: every refund on the customer's orders, where it went, and a way to dispute an order. */
export default function RefundHistoryPage() {
  usePageTitle('Refund History');
  const { toast } = useToast();
  const query = useAsync(() => wallet.refunds(), []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ orderNumber: '', message: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const r = await wallet.dispute({ orderNumber: form.orderNumber.trim(), message: form.message.trim() });
      toast(`Dispute ${r.ticket} sent. We will decide and write back.`);
      setOpen(false);
      setForm({ orderNumber: '', message: '' });
    } catch (err) {
      setErrors(err.fields ?? {});
      toast(err.message, { tone: 'error' });
    } finally { setBusy(false); }
  };

  return (
    <PortalPage title="Refund History" description="Money returned to you, and where it went." actions={<Button variant="secondary" icon="gavel" onClick={() => setOpen(true)}>Dispute an order</Button>}>
      <AsyncState query={query}>{(r) => <RefundsTable items={r.items} />}</AsyncState>
      <Modal open={open} onClose={() => setOpen(false)} title="Dispute an order" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button loading={busy} onClick={send}>Send dispute</Button></>}>
        <form onSubmit={send} className="space-y-md">
          <p className="font-body text-body-sm text-logo-slate">Use this when something is wrong with an order and a return is not the answer. Our team decides on a refund, a part refund or no refund, and tells you why.</p>
          <Field label="Order number" placeholder="MTF-26-ABC123" value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} error={errors.orderNumber} required />
          <Field as="textarea" label="What went wrong?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} error={errors.message} required />
        </form>
      </Modal>
    </PortalPage>
  );
}
