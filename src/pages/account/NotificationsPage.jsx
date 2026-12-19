import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getNotifications, markNotificationsRead } from '../../services/accountApi';
import { cx, formatDateTime } from '../../utils/format';

const ICONS = { collection: 'storefront', support: 'support_agent', return: 'assignment_return', 'price-drop': 'trending_down', order: 'package_2', wallet: 'account_balance_wallet' };

/** Relative time ("2 h ago") for recent items, a date otherwise. */
function timeAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  if (mins < 60 * 24 * 7) return `${Math.round(mins / 1440)} d ago`;
  return formatDateTime(iso);
}

/** Notifications inbox (Stitch "Notifications"). */
export default function NotificationsPage() {
  usePageTitle('Notifications');
  const { data, loading } = useAsync(() => getNotifications(), []);
  const [items, setItems] = useState(null);
  const [tab, setTab] = useState('all');
  const list = items ?? data ?? [];
  const unread = list.filter((n) => !n.read).length;
  const shown = tab === 'unread' ? list.filter((n) => !n.read) : list;

  const markAll = async () => setItems(await markNotificationsRead());
  const markOne = async (id) => setItems(await markNotificationsRead([id]));

  return (
    <AccountPage title="Notifications" description="Order updates, Retail Point alerts and wishlist price drops." actions={unread > 0 && <Button variant="secondary" size="sm" icon="done_all" onClick={markAll}>Mark all as read</Button>}>
      <Tabs tabs={[{ value: 'all', label: 'All' }, { value: 'unread', label: `Unread (${unread})` }]} value={tab} onChange={setTab} />
      {loading && !items ? (
        <div className="space-y-sm">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : shown.length === 0 ? (
        <EmptyState icon="notifications_off" title="You're all caught up">New updates about your orders will appear here.</EmptyState>
      ) : (
        <ul className="bg-surface border border-border rounded-md divide-y divide-border overflow-hidden">
          {shown.map((n) => (
            <li key={n.id} className={cx('flex items-start gap-md p-lg transition-colors duration-state-change', !n.read && 'bg-muted/50')}>
              <span className={cx('w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0', n.read ? 'bg-muted text-logo-slate' : 'bg-primary text-on-primary')}>
                <Icon name={ICONS[n.kind] ?? 'notifications'} className="text-title-md" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-x-md">
                  <p className={cx('font-body text-body-sm', n.read ? 'text-on-surface' : 'text-on-surface font-medium')}>
                    {!n.read && <span className="inline-block w-2 h-2 rounded-full bg-tertiary mr-sm align-middle" aria-label="Unread" />}
                    {n.title}
                  </p>
                  <span className="font-label text-label text-logo-slate whitespace-nowrap">{timeAgo(n.at)}</span>
                </div>
                <p className="font-body text-body-sm text-logo-slate mt-xs">{n.body}</p>
                <div className="flex flex-wrap gap-md mt-sm font-navigation text-navigation">
                  <Link to={n.to} onClick={() => !n.read && markOne(n.id)} className="text-primary hover:underline">{n.cta}</Link>
                  {!n.read && <button type="button" onClick={() => markOne(n.id)} className="text-logo-slate hover:text-on-surface">Mark as read</button>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="font-body text-body-sm text-logo-slate">Choose which emails you get in <Link to="/account/profile" className="text-primary underline decoration-dotted">Profile › Communication preferences</Link>.</p>
    </AccountPage>
  );
}
