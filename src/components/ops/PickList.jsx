import PropTypes from 'prop-types';
import Button from '../ui/Button';
import { cx } from '../../utils/format';

/** Pick-list lines sorted by bin, with a progress bar and a "mark picked" button that works like one scan of the item. */
export default function PickList({ lines, onPick, busy }) {
  return (
    <ul className="space-y-sm">
      {lines.map((l) => {
        const done = l.picked >= l.quantity;
        return (
          <li key={l.id} className={cx('rounded-md border p-md flex flex-wrap items-center justify-between gap-md', done ? 'border-success bg-[#E7F5EE]/50' : 'border-border bg-surface')}>
            <div className="min-w-0">
              <p className="font-label text-label text-primary">Bin {l.bin ?? 'not set'}</p>
              <p className="font-body text-body-medium text-on-surface">{l.name}{l.option ? ` · ${l.option}` : ''}</p>
              <p className="font-label text-label text-logo-slate">{l.sku}</p>
            </div>
            <div className="flex items-center gap-md">
              <span className="font-title text-title-md tabular-nums">{l.picked} / {l.quantity}</span>
              {onPick && !done && <Button size="sm" variant="secondary" icon="check" loading={busy === l.id} onClick={() => onPick(l)}>Mark picked</Button>}
              {done && <span className="text-success font-label text-label">Picked</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
PickList.propTypes = { lines: PropTypes.array.isRequired, onPick: PropTypes.func, busy: PropTypes.string };
