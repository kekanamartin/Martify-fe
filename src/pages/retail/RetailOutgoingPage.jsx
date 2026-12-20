import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { rp } from '../../services/logisticsApi';
import { formatDate } from '../../utils/format';

/** Parcels that were not collected in time. The operator returns them to the sender after the holding time. */
export default function RetailOutgoingPage() {
  usePageTitle('Parcels to Return');
  const { query, setPage } = usePaged(rp.parcels, { view: 'overdue' });
  const [open, setOpen] = useState(null);
  const [run, busy] = useAction();
  const go = async () => {
    const r = await run('r', () => rp.returnParcel(open.id), (x) => `Parcel returned to the sender. Return ${x.returnReference ?? ''} was opened and the return fee was recorded.`);
    if (r) { setOpen(null); query.reload(); }
  };
  return (
    <PortalPage title="Parcels to return" description="Parcels nobody collected within the holding time. Hand them back to the courier.">
      <ServerTable query={query} onPage={setPage} empty="Nothing to return" emptyText="Parcels appear here when their holding time is over." emptyIcon="assignment_return"
        columns={[
          { key: 'trackingNumber', header: 'Parcel', render: (p) => <span><span className="font-medium text-primary">{p.trackingNumber}</span><span className="block font-label text-label text-logo-slate">{p.orderNumber}</span></span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'holdUntil', header: 'Holding time ended', render: (p) => formatDate(p.holdUntil) },
          { key: 'act', header: '', render: (p) => <span className="flex justify-end"><Button size="sm" icon="undo" onClick={() => setOpen(p)}>Return to sender</Button></span> },
        ]} />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title="Return this parcel?" size="sm">
        {open && (
          <div className="space-y-md">
            <p className="font-body text-body-sm text-logo-slate">{open.trackingNumber} goes back to the sender. The customer can no longer collect it.</p>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setOpen(null)}>Not yet</Button><Button variant="danger" loading={busy === 'r'} onClick={go}>Return it</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
