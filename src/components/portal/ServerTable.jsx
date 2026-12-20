import PropTypes from 'prop-types';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';
import Skeleton from '../ui/Skeleton';
import { cx } from '../../utils/format';

/**
 * Table for lists that the server filters and pages (`{ items, total, page, pages, pageSize }`).
 * The page owns the filters and the page number; this shows loading, error, empty and the pager.
 */
export default function ServerTable({ columns, query, onPage, onRowClick, rowKey = (r) => r.id, empty = 'Nothing to show', emptyText, minWidth = 720, stack = true }) {
  const { data, loading, error, reload } = query;
  if (error) return <EmptyState icon="cloud_off" title="We could not load this list" action={<Button onClick={reload}>Try again</Button>}>{error.message}</EmptyState>;
  if (loading && !data) return <Skeleton className="h-64" />;
  if (!data.items.length) return <EmptyState icon="search_off" title={empty}>{emptyText}</EmptyState>;
  const from = (data.page - 1) * data.pageSize + 1;
  const to = Math.min(data.total, data.page * data.pageSize);
  return (
    <div className={cx('space-y-md', loading && 'opacity-70 transition-opacity')} aria-busy={loading}>
      {stack && (
        <ul className="md:hidden space-y-md">
          {data.items.map((r) => (
            <li key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx('bg-surface border border-border rounded-md p-lg space-y-xs', onRowClick && 'cursor-pointer active:bg-muted/50')}>
              {columns.map((c) => (
                <div key={c.key} className="flex items-start justify-between gap-md font-body text-body-sm">
                  {c.header && <span className="text-logo-slate shrink-0">{c.header}</span>}
                  <span className={cx('min-w-0 break-words', c.header ? 'text-right' : 'w-full')}>{c.render ? c.render(r) : r[c.key]}</span>
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
      <div className={cx('bg-surface border border-border rounded-md overflow-x-auto relative', stack && 'hidden md:block')}>
        <table className="w-full text-left font-body text-body-sm" style={{ minWidth }}>
          <thead className="bg-muted/50 font-label text-label text-logo-slate">
            <tr>{columns.map((c) => <th key={c.key} scope="col" className={cx('px-lg py-md font-normal whitespace-nowrap', c.align === 'right' && 'text-right')}>{c.header || <span className="sr-only">Actions</span>}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.items.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter') onRowClick(r); } : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                className={cx(onRowClick && 'cursor-pointer hover:bg-muted/40 focus-visible:bg-muted/60 focus-visible:outline-none')}
              >
                {columns.map((c) => <td key={c.key} className={cx('px-lg py-md align-middle', c.align === 'right' && 'text-right tabular-nums', c.className)}>{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-sm">
        <p className="font-label text-label text-logo-slate tabular-nums">{from}–{to} of {data.total}</p>
        <Pagination page={data.page} pages={data.pages} onChange={onPage} />
      </div>
    </div>
  );
}

ServerTable.propTypes = {
  columns: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string.isRequired, header: PropTypes.string, render: PropTypes.func, align: PropTypes.oneOf(['right']), className: PropTypes.string })).isRequired,
  query: PropTypes.object.isRequired,
  onPage: PropTypes.func.isRequired,
  onRowClick: PropTypes.func,
  rowKey: PropTypes.func,
  empty: PropTypes.string,
  emptyText: PropTypes.string,
  minWidth: PropTypes.number,
  /** On phones show each row as a card (default). */
  stack: PropTypes.bool,
};
