import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import DetailList from '../../components/portal/DetailList';
import StatusBadge from '../../components/portal/StatusBadge';
import ReasonModal from '../../components/portal/ReasonModal';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import Icon from '../../components/ui/Icon';
import { getVendors, openVendorDocument, setBankVerified, setDocumentStatus, setVendorFeatured, setVendorStatus } from '../../services/adminLive';
import { categoryById } from '../../data/mockCategories';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDate } from '../../utils/format';

const DECLINE = ['Documents unclear or incomplete', 'Business details could not be verified', 'Products not allowed on Martify', 'Duplicate application'];
const SUSPEND = ['Bank or compliance document expired', 'Repeated late dispatch', 'Counterfeit or prohibited products', 'Customer complaints under review'];
const catName = (id) => categoryById[id]?.name ?? (id || '—');

/**
 * Vendors list, application review and approval (Stitch "Vendors (List, Detail & Approval)").
 * Marketplace admins approve, decline or suspend; finance marks bank accounts as verified.
 */
export default function AdminVendorsPage() {
  usePageTitle('Vendors');
  const { user } = useAuth();
  const canReview = can(user, ['vendors.review']);
  const canBank = can(user, ['vendors.bank.verify']);
  const canDocs = can(user, ['vendors.documents.read']);
  const { data, loading, reload } = useAsync(() => getVendors(), []);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const [reasonFor, setReasonFor] = useState(null);
  const v = data?.find((x) => x.id === openId);
  const pending = v?.status === 'Pending review';

  const setStatus = async (status, note) => {
    const ok = await run('status', () => setVendorStatus(v.id, status, note), {
      Approved: pending ? `${v.name} approved. Welcome email sent.` : `${v.name} reinstated.`,
      Declined: 'Application declined. The applicant is emailed the reason.',
      Suspended: `${v.name} suspended. Their products are hidden.`,
    }[status]);
    if (ok) {
      setReasonFor(null);
      reload();
    }
  };

  const columns = [
    { key: 'name', header: 'Vendor', render: (x) => <div><p className="text-on-surface font-medium">{x.name}</p><p className="font-label text-label text-logo-slate">{x.city}, {x.province}</p></div> },
    { key: 'applicationId', header: 'Reference', render: (x) => <span className="tabular-nums text-logo-slate">{x.applicationId}</span> },
    { key: 'category', header: 'Main category', render: (x) => catName(x.category) },
    { key: 'appliedAt', header: 'Applied', sort: (x) => x.appliedAt, render: (x) => formatDate(x.appliedAt) },
    { key: 'products', header: 'Products', align: 'right' },
    { key: 'status', header: 'Status', render: (x) => <StatusBadge status={x.status} size="sm" /> },
  ];

  return (
    <PortalPage title="Vendors" description="Applications, approved sellers, documents and bank verification.">
      <DataTable
        columns={columns}
        rows={data ?? []}
        loading={loading}
        onRowClick={(x) => setOpenId(x.id)}
        searchText={(x) => `${x.name} ${x.legalName} ${x.registrationNo} ${x.contact.email} ${x.applicationId}`}
        searchPlaceholder="Name, CIPC number, email or reference"
        filters={[
          { value: 'review', label: 'Applications', test: (x) => x.status === 'Pending review' },
          { value: 'Approved', label: 'Approved', test: (x) => x.status === 'Approved' },
          { value: 'Suspended', label: 'Suspended', test: (x) => x.status === 'Suspended' },
          { value: 'Declined', label: 'Declined', test: (x) => x.status === 'Declined' },
          { value: 'all', label: 'All' },
        ]}
      />

      <Drawer
        padded
        open={Boolean(v)}
        onClose={() => setOpenId(null)}
        title={v?.name ?? ''}
        width="max-w-xl"
        footer={v && canReview && (
          <div className="flex flex-wrap justify-end gap-sm">
            {pending && (
              <>
                <Button variant="secondary" onClick={() => setReasonFor('Declined')}>Decline</Button>
                <Button icon="verified" loading={busy === 'status'} onClick={() => setStatus('Approved')}>Approve vendor</Button>
              </>
            )}
            {v.status === 'Approved' && <Button variant="danger" onClick={() => setReasonFor('Suspended')}>Suspend</Button>}
            {(v.status === 'Suspended' || v.status === 'Declined') && <Button loading={busy === 'status'} onClick={() => setStatus('Approved')}>{v.status === 'Declined' ? 'Approve after all' : 'Reinstate'}</Button>}
          </div>
        )}
      >
        {v && (
          <div className="space-y-lg">
            <div className="flex flex-wrap gap-sm">
              <StatusBadge status={v.status} />
              {v.vatRegistered && <Badge tone="info">VAT registered</Badge>}
              {v.bankVerified ? <Badge tone="success">Bank verified</Badge> : <Badge tone="danger">Bank not verified</Badge>}
              {v.featured && <Badge tone="promo">Featured</Badge>}
            </div>
            {v.statusNote && <p className="rounded-md bg-muted p-md font-body text-body-sm">Reason given: {v.statusNote}</p>}
            <DetailList items={[
              ['Reference', v.applicationId],
              ['Registered name', v.legalName],
              ['CIPC number', v.registrationNo ?? 'Sole proprietor'],
              ['VAT number', v.vatRegistered ? v.vatNo : 'Not VAT registered'],
              ['Owner or representative', v.owner],
              ['Contact person', v.contact.name],
              ['Email', v.contact.email],
              ['Mobile', v.contact.phone],
              ['Business address', v.address],
              ['Main category', catName(v.category)],
              ['Applied', formatDate(v.appliedAt)],
              ['Products', v.products],
            ]} />

            <section className="space-y-sm">
              <h3 className="font-title text-body-medium text-on-surface">Bank account</h3>
              {v.bank ? (
                <div className="rounded-md border border-border p-md font-body text-body-sm space-y-xs">
                  <p>{v.bank.bankName} · {v.bank.accountType} · •••• {v.bank.accountLast4} · branch {v.bank.branchCode}</p>
                  <p className="text-logo-slate">Holder: {v.bank.accountHolder}</p>
                  {canBank && (
                    <Button size="sm" variant={v.bankVerified ? 'ghost' : 'secondary'} loading={busy === 'bank'} onClick={async () => { if (await run('bank', () => setBankVerified(v.id, !v.bankVerified), v.bankVerified ? 'Bank verification removed.' : 'Bank account marked as verified.')) reload(); }}>
                      {v.bankVerified ? 'Remove verification' : 'Mark as verified'}
                    </Button>
                  )}
                </div>
              ) : <p className="font-body text-body-sm text-logo-slate">No bank account on file.</p>}
            </section>

            <section className="space-y-sm">
              <h3 className="font-title text-body-medium text-on-surface">Documents</h3>
              <ul className="divide-y divide-border rounded-md border border-border">
                {v.documents.length === 0 && <li className="px-md py-sm font-body text-body-sm text-logo-slate">No documents uploaded.</li>}
                {v.documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-sm px-md py-sm font-body text-body-sm">
                    <Icon name="description" className="text-primary" />
                    <span className="flex-1 min-w-[10rem]">{d.type}<span className="block font-label text-label text-logo-slate">{d.file} · {formatDate(d.uploadedAt)}</span></span>
                    <StatusBadge status={d.status === 'Uploaded' ? 'Needs check' : d.status} size="sm" />
                    <span className="flex gap-xs">
                      {canDocs && <Button size="sm" variant="ghost" onClick={() => run('open', () => openVendorDocument(v.id, d.id))}>View</Button>}
                      {canReview && d.status !== 'Approved' && <Button size="sm" variant="secondary" onClick={async () => { if (await run('doc', () => setDocumentStatus(v.id, d.id, 'Approved'), 'Document accepted.')) reload(); }}>Accept</Button>}
                      {canReview && d.status !== 'Rejected' && <Button size="sm" variant="ghost" onClick={async () => { if (await run('doc', () => setDocumentStatus(v.id, d.id, 'Rejected'), 'Vendor asked to upload it again.')) reload(); }}>Reject</Button>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {canReview && v.status === 'Approved' && (
              <section className="space-y-sm">
                <h3 className="font-title text-body-medium text-on-surface">Storefront</h3>
                <Button size="sm" variant="secondary" loading={busy === 'feature'} onClick={async () => { if (await run('feature', () => setVendorFeatured(v.id, !v.featured), v.featured ? 'Removed from featured vendors.' : 'Shown under featured vendors.')) reload(); }}>
                  {v.featured ? 'Remove from featured vendors' : 'Feature on the home page'}
                </Button>
                <p className="font-body text-body-sm text-logo-slate">Commission follows the category rates in Commercial Settings. Vendor-specific rates arrive with commission rules (Module 4).</p>
              </section>
            )}
          </div>
        )}
      </Drawer>

      <ReasonModal
        open={Boolean(reasonFor)}
        onClose={() => setReasonFor(null)}
        title={reasonFor === 'Declined' ? 'Decline application?' : 'Suspend this vendor?'}
        description={reasonFor === 'Suspended' ? 'Their products are hidden from customers until they are reinstated.' : 'The applicant is emailed this reason.'}
        options={reasonFor === 'Declined' ? DECLINE : SUSPEND}
        confirmLabel={reasonFor === 'Declined' ? 'Decline' : 'Suspend'}
        busy={busy === 'status'}
        onConfirm={(r) => setStatus(reasonFor, r)}
      />
    </PortalPage>
  );
}
