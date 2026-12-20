import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Icon from '../../components/ui/Icon';
import { shopApi } from '../../services/shopApi';
import { cx, formatDateTime } from '../../utils/format';

/** Staff notifications, shared by every staff portal. Uses the same real notifications as customers. */
export default function StaffNotificationsPage() {
  usePageTitle('Notifications');
  const navigate = useNavigate();
  const query = useAsync(() => shopApi.notifications({ page: 1, pageSize: 30 }), []);
  const unread = query.data?.unread ?? 0;
  const open = async (n) => {
    if (!n.read) await shopApi.markRead(n.id).catch(() => {});
    if (n.link) navigate(n.link); else query.reload();
  };
  return (
    <PortalPage title="Notifications" description={unread ? `${unread} unread` : 'All caught up'} width="max-w-5xl"
      actions={<Button variant="secondary" icon="done_all" disabled={!unread} onClick={async () => { await shopApi.markAllRead(); query.reload(); }}>Mark all as read</Button>}>
      <AsyncState query={query}>
        {(data) => (data.items.length === 0 ? <EmptyState icon="notifications" title="No notifications yet">Updates about your work appear here.</EmptyState> : (
          <ul className="bg-surface border border-border rounded-md divide-y divide-border">
            {data.items.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => open(n)} className={cx('w-full text-left flex items-start gap-md px-lg py-md hover:bg-muted/60', !n.read && 'bg-muted/40')}>
                  <Icon name="notifications" className="text-primary shrink-0 mt-[2px]" />
                  <span className="flex-1 min-w-0">
                    <span className={cx('block font-body text-body-sm', n.read ? 'text-on-surface' : 'text-on-surface font-medium')}>{n.title}</span>
                    <span className="block font-body text-body-sm text-logo-slate">{n.body}</span>
                    <span className="block font-label text-label text-logo-slate tabular-nums">{formatDateTime(n.createdAt ?? n.at)}</span>
                  </span>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-primary mt-sm shrink-0" aria-label="Unread" />}
                </button>
              </li>
            ))}
          </ul>
        ))}
      </AsyncState>
    </PortalPage>
  );
}
