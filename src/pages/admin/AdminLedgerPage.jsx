import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { adminFin } from '../../services/financeApi';
import { formatRand } from '../../utils/format';

const KINDS = ['ORDER_PAID', 'PROVIDER_FEE', 'RELEASE', 'REFUND', 'REFUND_PAID', 'RETAIL_POINT_FEE', 'RETAIL_POINT_FEE_BACK', 'COURIER_COST', 'WALLET_TOP_UP', 'WALLET_RESERVE', 'WALLET_RELEASE', 'PAYOUT_RESERVED', 'PAYOUT_PAID', 'UNALLOCATED_PAYMENT', 'REVERSAL'];

/** The ledger: every posting with its debit and credit lines. Postings are never edited; a mistake is fixed with a reversal. */
export default function AdminLedgerPage() {
  usePageTitle('Ledger');
  const [kind, setKind] = useState('');
  const [order, setOrder] = useState('');
  const [open, setOpen] = useState(null);
  const { query, setPage } = usePaged((p) => adminFin.ledger(p), { ...(kind && { kind }), ...(order.trim() && { order: order.trim() }) }, 25);
  return (
    <PortalPage title="Ledger" description="Every movement of money, as balanced debit and credit lines.">
      <div className="flex flex-wrap gap-md">
        <Field as="select" label="Kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All</option>{KINDS.map((k) => <option key={k} value={k}>{k.replace(/_/g, ' ').toLowerCase()}</option>)}</Field>
        <Field label="Order number" placeholder="MTF-26-…" value={order} onChange={(e) => setOrder(e.target.value)} />
      </div>
      <ServerTable
        query={query} onPage={setPage} onRowClick={setOpen} empty="No postings" minWidth={720}
        columns={[
          { key: 'atText', header: 'Date' },
          { key: 'description', header: 'What happened', render: (p) => <span>{p.description}<span className="block font-label text-label text-logo-slate">{p.reference}</span></span> },
          { key: 'kind', header: 'Kind', render: (p) => <Badge size="sm" tone="info">{p.kind.replace(/_/g, ' ').toLowerCase()}</Badge> },
          { key: 'total', header: 'Amount', align: 'right', render: (p) => formatRand(p.lines.filter((l) => l.direction === 'DEBIT').reduce((n, l) => n + l.amount, 0)) },
        ]}
      />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title="Posting" size="lg">
        {open && (
          <div className="space-y-md font-body text-body-sm">
            <p>{open.description}</p>
            <p className="text-logo-slate">{open.reference} · {open.atText} · by {open.createdBy}</p>
            <table className="w-full text-left"><thead className="font-label text-label text-logo-slate"><tr><th className="py-xs font-normal">Account</th><th className="py-xs font-normal text-right">Debit</th><th className="py-xs font-normal text-right">Credit</th></tr></thead>
              <tbody className="divide-y divide-border">{open.lines.map((l) => <tr key={l.id}><td className="py-xs">{String(l.account).replace(/_/g, ' ').toLowerCase()}{l.memo && <span className="block font-label text-label text-logo-slate">{l.memo}</span>}</td><td className="py-xs text-right tabular-nums">{l.direction === 'DEBIT' ? formatRand(l.amount) : ''}</td><td className="py-xs text-right tabular-nums">{l.direction === 'CREDIT' ? formatRand(l.amount) : ''}</td></tr>)}</tbody></table>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
