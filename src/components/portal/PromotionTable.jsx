import PropTypes from 'prop-types';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { formatDateTime, formatRand } from '../../utils/format';

const STATE = { live: ['success', 'Live'], scheduled: ['info', 'Scheduled'], ended: ['outline', 'Ended'], inactive: ['danger', 'Switched off'] };

/** List of promotions with state, dates, prices and Edit / Switch off buttons. */
export default function PromotionTable({ items, onEdit, onEnd, onStart, showVendor = false }) {
  return (
    <ul className="space-y-md">
      {items.map((p) => {
        const [tone, label] = STATE[p.state] ?? ['outline', p.state];
        return (
          <li key={p.id} className="bg-surface border border-border rounded-md p-lg">
            <div className="flex flex-wrap items-start justify-between gap-md mb-sm">
              <div>
                <p className="font-title text-body-medium text-on-surface">{p.title}</p>
                <p className="font-label text-label text-logo-slate">{p.typeLabel} · {formatDateTime(p.startsAt)} to {formatDateTime(p.endsAt)}{showVendor && ` · ${p.vendor?.name ?? 'Martify'}`} · Funded by {p.fundedBy.toLowerCase()}</p>
              </div>
              <Badge tone={tone} size="sm">{label}</Badge>
            </div>
            <ul className="font-body text-body-sm text-on-surface space-y-xs mb-md">
              {p.items.map((i) => (
                <li key={i.productId} className="flex flex-wrap justify-between gap-md"><span>{i.name}</span><span className="tabular-nums"><span className="text-logo-slate line-through mr-sm">{formatRand(i.normalPrice)}</span>{formatRand(i.promoPrice)}{i.stockLimit ? ` · ${i.sold}/${i.stockLimit} sold` : ` · ${i.sold} sold`}</span></li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-sm">
              <Button size="sm" variant="secondary" icon="edit" onClick={() => onEdit(p)}>Edit</Button>
              {p.state !== 'inactive' && p.state !== 'ended' && <Button size="sm" variant="ghost" icon="power_settings_new" onClick={() => onEnd(p)}>Switch off</Button>}
              {p.state === 'inactive' && onStart && <Button size="sm" variant="ghost" icon="power_settings_new" onClick={() => onStart(p)}>Switch on</Button>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

PromotionTable.propTypes = { items: PropTypes.array.isRequired, onEdit: PropTypes.func.isRequired, onEnd: PropTypes.func.isRequired, onStart: PropTypes.func, showVendor: PropTypes.bool };
