import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Tabs from '../../components/ui/Tabs';
import useAction from '../../hooks/useAction';
import { shopApi } from '../../services/shopApi';
import { cx, formatDateTime } from '../../utils/format';

/** Account › Notifications: in-app messages about orders, refunds and support. */
export default function NotificationsPage() {
  usePageTitle('Notifications');
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const query = useAsync(() => shopApi.notifications({ unread: tab === 'unread', page, pageSize: 15 }), [tab, page]);
  const [run] = useAction();

  const markAll = async () => { if (await run('all', () => shopApi.markAllRead(), 'All notifications marked as read.')) query.reload(); };
  const markOne = async (n) => { if (!n.read) { await shopApi.markRead(n.id).catch(() => {}); query.reload(); } };

  return (
    <AccountPage
      title="Notifications"
      description="Order, payment, refund and support updates."
      actions={(query.data?.unread ?? 0) > 0 && <Button variant="secondary" size="sm" icon="done_all" onClick={markAll}>Mark all as read</Button>}
    >
      <Tabs tabs={[{ value: 'all', label: 'All' }, { value: 'unread', label: `Unread${query.data ? ` (${query.data.unread})` : ''}` }]} value={tab} onChange={(v) => { setTab(v); setPage(1); }} />
      <AsyncState query={query}>
        {(data) => data.items.length === 0 ? (
          <EmptyState icon="notifications" title={tab === 'unread' ? 'You are all caught up' : 'No notifications yet'}>{tab === 'unread' ? 'There is nothing unread.' : 'Updates about your orders and support tickets will show up here.'}</EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-border bg-surface border border-border rounded-md">
              {data.items.map((n) => (
                <li key={n.id} className={cx('px-lg py-md', !n.read && 'bg-muted/60')}>
                  <div className="flex items-start justify-between gap-md">
                    <div className="min-w-0">
                      <p className="font-title text-body-medium text-on-surface">{!n.read && <span className="inline-block w-2 h-2 rounded-full bg-primary mr-sm align-middle" aria-label="Unread" />}{n.title}</p>
                      <p className="font-body text-body-sm text-logo-slate whitespace-pre-line">{n.body}</p>
                      <p className="font-label text-label text-logo-slate mt-xs tabular-nums">{formatDateTime(n.createdAt)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-xs shrink-0">
                      {n.link && <Link to={n.link} onClick={() => markOne(n)} className="font-navigation text-navigation text-primary hover:underline">Open</Link>}
                      {!n.read && <button type="button" onClick={() => markOne(n)} className="font-label text-label text-logo-slate underline decoration-dotted">Mark as read</button>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )}
      </AsyncState>
    </AccountPage>
  );
}
