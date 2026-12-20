import PropTypes from 'prop-types';
import AsyncState from '../ui/AsyncState';
import EmptyState from '../ui/EmptyState';
import { cx } from '../../utils/format';

/**
 * A list from the API that is not paged ({ items } or an array). Table on tablets and desktops, stacked
 * cards on phones (every column becomes a labelled line). Shows loading, error and empty states.
 */
export default function OpsList({ query, columns, rowKey = (r) => r.id, onRowClick, empty = 'Nothing here yet', emptyText, emptyIcon = 'inbox', pick = (d) => d?.items ?? d, rowClass }) {
  return (
    <AsyncState query={query}>
      {(data) => {
        const rows = pick(data) ?? [];
        if (!rows.length) return <EmptyState icon={emptyIcon} title={empty}>{emptyText}</EmptyState>;
        return (
          <>
            <div className="hidden md:block bg-surface border border-border rounded-md overflow-x-auto relative">
              <table className="w-full text-left font-body text-body-sm">
                <thead className="bg-muted/50 font-label text-label text-logo-slate">
                  <tr>{columns.map((c) => <th key={c.key} scope="col" className={cx('px-lg py-md font-normal whitespace-nowrap', c.align === 'right' && 'text-right')}>{c.header || <span className="sr-only">Actions</span>}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((r) => (
                    <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx(onRowClick && 'cursor-pointer hover:bg-muted/40', rowClass?.(r))}>
                      {columns.map((c) => <td key={c.key} className={cx('px-lg py-md align-middle', c.align === 'right' && 'text-right tabular-nums', c.className)}>{c.render ? c.render(r) : r[c.key] ?? '–'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="md:hidden space-y-md">
              {rows.map((r) => (
                <li key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx('bg-surface border border-border rounded-md p-lg space-y-xs', onRowClick && 'active:bg-muted/50', rowClass?.(r))}>
                  {columns.map((c) => (
                    <div key={c.key} className="flex items-start justify-between gap-md font-body text-body-sm">
                      {c.header && <span className="text-logo-slate shrink-0">{c.header}</span>}
                      <span className={cx('min-w-0 text-right break-words', !c.header && 'w-full text-left')}>{c.render ? c.render(r) : r[c.key] ?? '–'}</span>
                    </div>
                  ))}
                </li>
              ))}
            </ul>
          </>
        );
      }}
    </AsyncState>
  );
}

OpsList.propTypes = {
  query: PropTypes.object.isRequired,
  columns: PropTypes.array.isRequired,
  rowKey: PropTypes.func,
  onRowClick: PropTypes.func,
  empty: PropTypes.string,
  emptyText: PropTypes.node,
  emptyIcon: PropTypes.string,
  pick: PropTypes.func,
  rowClass: PropTypes.func,
};
