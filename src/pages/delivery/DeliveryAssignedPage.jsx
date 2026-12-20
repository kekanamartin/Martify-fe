import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import EmptyState from '../../components/ui/EmptyState';
import Icon from '../../components/ui/Icon';
import Tabs from '../../components/ui/Tabs';
import Pagination from '../../components/ui/Pagination';
import Pill from '../../components/ops/Pill';
import { driver } from '../../services/logisticsApi';
import { label } from '../../components/ops/status';
import { formatDateTime } from '../../utils/format';

/** The driver's own tasks, phone first. Open a task for the address, instructions and the buttons. */
export default function DeliveryAssignedPage() {
  usePageTitle('My Tasks');
  const [view, setView] = useState('active');
  const { query, page, setPage } = usePaged(driver.tasks, { view }, 20);
  return (
    <PortalPage title="My tasks" description="Parcels assigned to you.">
      <Tabs value={view} onChange={setView} tabs={[{ value: 'active', label: 'To do' }, { value: 'done', label: 'Finished' }]} />
      <AsyncState query={query}>
        {(res) => (res.items.length === 0 ? <EmptyState icon="two_wheeler" title={view === 'active' ? 'No tasks right now' : 'Nothing finished yet'}>{view === 'active' ? 'New tasks appear here when the warehouse or distribution centre assigns them.' : 'Finished tasks appear here.'}</EmptyState> : (
          <>
            <ul className="space-y-md">
              {res.items.map((t) => (
                <li key={t.id}>
                  <Link to={`/delivery/task/${t.id}`} className="block bg-surface border border-border rounded-md p-lg space-y-xs active:bg-muted/50 hover:border-primary">
                    <span className="flex items-start justify-between gap-md"><span className="font-title text-body-medium text-primary">{t.trackingNumber}</span><Pill code={t.status} /></span>
                    <span className="flex items-start gap-sm font-body text-body-sm"><Icon name="trip_origin" className="text-logo-slate text-[18px]" />{t.from}</span>
                    <span className="flex items-start gap-sm font-body text-body-sm"><Icon name="location_on" className="text-primary text-[18px]" />{t.to}</span>
                    <span className="block font-label text-label text-logo-slate">{label(t.kind)} · {t.weightKg} kg · {formatDateTime(t.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={page} pages={res.pages} onChange={setPage} />
          </>
        ))}
      </AsyncState>
    </PortalPage>
  );
}
