import { useState } from 'react';
import PropTypes from 'prop-types';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import useDebounce from '../../hooks/useDebounce';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { Statement } from '../../components/finance/FinanceBits';
import { adminFin } from '../../services/financeApi';
import { formatRand } from '../../utils/format';

/** One wallet type (customer, vendor, Retail Point, delivery partner or Martify) with balances and a statement per wallet. Read only: money only moves through postings. */
export default function AdminWalletsPage({ type, title, description }) {
  usePageTitle(title);
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 300);
  const [open, setOpen] = useState(null);
  const { query, setPage } = usePaged((p) => adminFin.wallets(p), { type, ...(dq && { q: dq }) }, 25);
  return (
    <PortalPage title={title} description={description}>
      {type !== 'MARTIFY' && <Field label="Search" icon="search" placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />}
      <ServerTable
        query={query} onPage={setPage} onRowClick={setOpen} empty="No wallets yet" emptyText="A wallet is created the first time money moves." minWidth={640}
        columns={[
          { key: 'owner', header: 'Holder' },
          { key: 'available', header: 'Available', align: 'right', render: (w) => formatRand(w.available) },
          { key: 'pending', header: 'Pending', align: 'right', render: (w) => formatRand(w.pending) },
          { key: 'reserved', header: 'Reserved', align: 'right', render: (w) => formatRand(w.reserved) },
          ...(type === 'CUSTOMER' ? [{ key: 'topUpTotal', header: 'Topped up', align: 'right', render: (w) => formatRand(w.topUpTotal) }] : []),
        ]}
      />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open ? `${open.owner}: statement` : ''} size="lg">
        {open && <Statement load={(p) => adminFin.walletStatement(open.id, p)} deps={[open.id]} />}
      </Modal>
    </PortalPage>
  );
}
AdminWalletsPage.propTypes = { type: PropTypes.string.isRequired, title: PropTypes.string.isRequired, description: PropTypes.string };
