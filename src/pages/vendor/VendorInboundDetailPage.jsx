import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Section from '../../components/ops/Section';
import Pill from '../../components/ops/Pill';
import { vendorIn } from '../../services/logisticsApi';
import { formatDate, formatDateTime } from '../../utils/format';

/** One inbound shipment: what was expected and what the warehouse counted (good, short, damaged). */
export default function VendorInboundDetailPage() {
  const { id } = useParams();
  usePageTitle('Inbound Shipment');
  const query = useAsync(() => vendorIn.one(id), [id]);
  const [run, busy] = useAction();
  return (
    <PortalPage title="Inbound shipment" crumbs={[{ label: 'Inbound shipments', to: '/vendor/inbound-shipments' }, { label: 'Details' }]}>
      <AsyncState query={query}>
        {(s) => (
          <div className="space-y-lg max-w-4xl">
            <Section title={s.reference} actions={<Pill code={s.status} />}>
              <dl className="grid sm:grid-cols-2 gap-md font-body text-body-sm">
                <div><dt className="text-logo-slate">Warehouse</dt><dd>{s.warehouse.name}</dd></div>
                <div><dt className="text-logo-slate">Carrier</dt><dd>{s.carrier || '–'}</dd></div>
                <div><dt className="text-logo-slate">Expected</dt><dd>{s.expectedAt ? formatDate(s.expectedAt) : '–'}</dd></div>
                <div><dt className="text-logo-slate">Created</dt><dd>{formatDateTime(s.createdAt)}</dd></div>
                {s.completedAt && <div><dt className="text-logo-slate">Received</dt><dd>{formatDateTime(s.completedAt)}</dd></div>}
                {s.notes && <div className="sm:col-span-2"><dt className="text-logo-slate">Your notes</dt><dd>{s.notes}</dd></div>}
                {s.receivingNote && <div className="sm:col-span-2"><dt className="text-logo-slate">Warehouse note</dt><dd>{s.receivingNote}</dd></div>}
              </dl>
              <div className="flex flex-wrap gap-sm pt-sm">
                {s.status !== 'CANCELLED' && <Button variant="secondary" icon="print" loading={busy === 'labels'} onClick={() => run('labels', () => vendorIn.labels(s.id))}>Print box labels (PDF)</Button>}
                {s.status === 'SUBMITTED' && <Button variant="danger" icon="cancel" loading={busy === 'cancel'} onClick={async () => { if (await run('cancel', () => vendorIn.cancel(s.id), 'Shipment cancelled.')) query.reload(); }}>Cancel shipment</Button>}
              </div>
            </Section>
            <Section title="Products">
              <div className="overflow-x-auto">
                <table className="w-full text-left font-body text-body-sm min-w-[560px]">
                  <thead className="font-label text-label text-logo-slate"><tr><th className="py-sm font-normal">Product</th><th className="font-normal text-right">Expected</th><th className="font-normal text-right">Received</th><th className="font-normal text-right">Damaged</th><th className="font-normal text-right">Short</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {s.items.map((i) => (
                      <tr key={i.id}>
                        <td className="py-sm">{i.name}{i.option ? ` · ${i.option}` : ''}<span className="block font-label text-label text-logo-slate">{i.sku}</span></td>
                        <td className="text-right tabular-nums">{i.expected}</td>
                        <td className="text-right tabular-nums">{i.received}</td>
                        <td className={`text-right tabular-nums ${i.damaged ? 'text-error' : ''}`}>{i.damaged}</td>
                        <td className={`text-right tabular-nums ${i.short && ['RECEIVED', 'RECEIVED_WITH_DIFFERENCES'].includes(s.status) ? 'text-error' : ''}`}>{['RECEIVED', 'RECEIVED_WITH_DIFFERENCES'].includes(s.status) ? i.short : '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          </div>
        )}
      </AsyncState>
    </PortalPage>
  );
}
