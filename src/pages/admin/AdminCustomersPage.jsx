import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import DetailList from '../../components/portal/DetailList';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import { getCustomers, setCustomerStatus } from '../../services/adminLive';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDate, formatDateTime } from '../../utils/format';

const LABEL = { ACTIVE: 'Active', SUSPENDED: 'Suspended', DISABLED: 'Disabled' };

/** Customers directory (Stitch "Admin Customers"). Orders and wallets are added in later modules. */
export default function AdminCustomersPage() {
  usePageTitle('Customers');
  const { user } = useAuth();
  const canManage = can(user, ['customers.manage']);
  const { data, loading, reload } = useAsync(() => getCustomers(), []);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const rows = data?.items ?? [];
  const c = rows.find((x) => x.id === openId);

  const columns = [
    { key: 'name', header: 'Customer', render: (x) => <div><p className="text-on-surface">{x.name}</p><p className="font-label text-label text-logo-slate">{x.email}</p></div> },
    { key: 'mobile', header: 'Mobile', render: (x) => <span className="tabular-nums">{x.mobile ?? '—'}</span> },
    { key: 'joined', header: 'Joined', sort: (x) => x.joined, render: (x) => formatDate(x.joined) },
    { key: 'lastLoginAt', header: 'Last sign-in', sort: (x) => x.lastLoginAt ?? '', render: (x) => (x.lastLoginAt ? formatDateTime(x.lastLoginAt) : 'Never') },
    { key: 'status', header: 'Status', render: (x) => <StatusBadge status={LABEL[x.status]} size="sm" /> },
  ];

  const setStatus = async (status) => {
    if (await run('s', () => setCustomerStatus(c.id, status), status === 'ACTIVE' ? 'Account reactivated.' : 'Account suspended. They are signed out everywhere.')) reload();
  };

  return (
    <PortalPage title="Customers" description="Registered shoppers. Personal details are shown only to staff who need them (POPIA).">
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRowClick={(x) => setOpenId(x.id)}
        searchText={(x) => `${x.name} ${x.email} ${x.mobile ?? ''}`}
        searchPlaceholder="Name, email or mobile"
        filters={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active', test: (x) => x.status === 'ACTIVE' }, { value: 'suspended', label: 'Suspended', test: (x) => x.status !== 'ACTIVE' }]}
      />
      <Drawer
        padded
        open={Boolean(c)}
        onClose={() => setOpenId(null)}
        title={c?.name ?? ''}
        footer={c && canManage && (c.status === 'ACTIVE'
          ? <Button variant="danger" block loading={busy === 's'} onClick={() => setStatus('SUSPENDED')}>Suspend account</Button>
          : <Button block loading={busy === 's'} onClick={() => setStatus('ACTIVE')}>Reactivate account</Button>)}
      >
        {c && (
          <div className="space-y-lg">
            <StatusBadge status={LABEL[c.status]} />
            <DetailList items={[
              ['Joined', formatDate(c.joined)],
              ['Email', `${c.email}${c.emailVerified ? ' ✓ verified' : ' (not verified)'}`],
              ['Mobile', c.mobile ? `${c.mobile}${c.mobileVerified ? ' ✓ verified' : ' (not verified)'}` : '—'],
              ['Marketing emails', c.marketingConsent ? 'Agreed' : 'No'],
              ['Delivery addresses', c.addresses],
              ['Last sign-in', c.lastLoginAt ? formatDateTime(c.lastLoginAt) : 'Never'],
            ]} />
            <p className="font-body text-body-sm text-logo-slate">Orders, spend and wallet appear here once checkout (Module 2) and wallets (Module 4) are live. Accounts never used for 6 months are deleted automatically.</p>
          </div>
        )}
      </Drawer>
    </PortalPage>
  );
}
