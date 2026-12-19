import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getStaffNotifications, markStaffNotifications } from '../../services/opsApi';
import { cx, formatDateTime } from '../../utils/format';

/** Staff notifications (Stitch "Notifications"), shared by every ops portal. */
export default function StaffNotificationsPage() {
  usePageTitle('Notifications');
  const navigate = useNavigate();
  const { data, reload } = useAsync(() => getStaffNotifications(), []);
  const unread = data?.filter((n) => !n.read).length ?? 0;
  const open = async (n) => { await markStaffNotifications([n.id]); if (n.link) navigate(n.link); else reload(); };
  return (
    <PortalPage title="Notifications" description={unread ? `${unread} unread` : 'All caught up'} width="max-w-5xl"
      actions={<Button variant="secondary" icon="done_all" disabled={!unread} onClick={async () => { await markStaffNotifications(); reload(); }}>Mark all as read</Button>}>
      {!data ? <Skeleton className="h-64" /> : (
        <ul className="bg-surface border border-border rounded-md divide-y divide-border">
          {data.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => open(n)} className={cx('w-full text-left flex items-start gap-md px-lg py-md hover:bg-muted/60', !n.read && 'bg-muted/40')}>
                <Icon name={n.icon} className="text-primary shrink-0 mt-[2px]" />
                <span className="flex-1 min-w-0">
                  <span className={cx('block font-body text-body-sm', n.read ? 'text-on-surface' : 'text-on-surface font-medium')}>{n.title}</span>
                  <span className="block font-body text-body-sm text-logo-slate">{n.body}</span>
                  <span className="block font-label text-label text-logo-slate tabular-nums">{formatDateTime(n.at)}</span>
                </span>
                {!n.read && <span className="w-2 h-2 rounded-full bg-primary mt-sm shrink-0" aria-label="Unread" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </PortalPage>
  );
}
