import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import Pill from '../../components/ops/Pill';
import { wh } from '../../services/logisticsApi';
import { TransferModal } from '../warehouse/WarehouseTransfersPage';
import { formatDate } from '../../utils/format';

/** Admin › Stock transfers: see every transfer and approve or reject requests. */
export default function AdminTransfersPage() {
  usePageTitle('Stock Transfers');
  const [tab, setTab] = useState('REQUESTED');
  const { query, setPage } = usePaged(wh.transfers, tab === 'ALL' ? {} : { status: tab });
  const [open, setOpen] = useState(null);
  const [decide, setDecide] = useState(null);
  const [note, setNote] = useState('');
  const [run, busy] = useAction();
  const go = async () => {
    const ok = await run('d', () => wh.transferAction(decide.t.id, decide.action, note ? { note } : {}), decide.action === 'approve' ? 'Transfer approved. The sending warehouse can now dispatch it.' : 'Transfer rejected.');
    if (ok) { setDecide(null); setNote(''); query.reload(); }
  };
  return (
    <PortalPage title="Stock transfers" description="Approve moves of stock between warehouses. Nothing moves until you approve.">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'REQUESTED', label: 'To approve' }, { value: 'APPROVED', label: 'Approved' }, { value: 'IN_TRANSIT', label: 'In transit' }, { value: 'ALL', label: 'All' }]} />
      <ServerTable query={query} onPage={setPage} onRowClick={setOpen} empty="No transfers here" emptyText="Warehouse managers request transfers from the Warehouse portal."
        columns={[
          { key: 'reference', header: 'Transfer', render: (t) => <span className="font-medium text-primary">{t.reference}</span> },
          { key: 'route', header: 'From → to', render: (t) => `${t.from.name} → ${t.to.name}` },
          { key: 'units', header: 'Units', align: 'right', render: (t) => t.items.reduce((n, i) => n + i.quantity, 0) },
          { key: 'at', header: 'Requested', render: (t) => formatDate(t.requestedAt) },
          { key: 'status', header: 'Status', render: (t) => <Pill code={t.status} /> },
          { key: 'act', header: '', render: (t) => t.status === 'REQUESTED' && (
            <span className="flex gap-xs justify-end" onClick={(e) => e.stopPropagation()}>
              <Button size="sm" onClick={() => setDecide({ t, action: 'approve' })}>Approve</Button>
              <Button size="sm" variant="secondary" onClick={() => setDecide({ t, action: 'reject' })}>Reject</Button>
            </span>
          ) },
        ]} />
      <TransferModal id={open?.id ?? null} myIds={[]} onClose={() => setOpen(null)} onChanged={() => query.reload()} />
      <Modal open={Boolean(decide)} onClose={() => setDecide(null)} title={decide?.action === 'approve' ? 'Approve this transfer?' : 'Reject this transfer?'} size="sm">
        {decide && (
          <div className="space-y-md">
            <p className="font-body text-body-sm text-logo-slate">{decide.t.reference}: {decide.t.from.name} → {decide.t.to.name}</p>
            <Field as="textarea" label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} inputClassName="min-h-[80px]" />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setDecide(null)}>Not yet</Button><Button variant={decide.action === 'approve' ? 'primary' : 'danger'} loading={busy === 'd'} onClick={go}>{decide.action === 'approve' ? 'Approve' : 'Reject'}</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
