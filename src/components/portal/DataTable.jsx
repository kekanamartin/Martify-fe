import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import Icon from '../ui/Icon';
import Tabs from '../ui/Tabs';
import Pagination from '../ui/Pagination';
import EmptyState from '../ui/EmptyState';
import Skeleton from '../ui/Skeleton';
import useDebounce from '../../hooks/useDebounce';
import { cx } from '../../utils/format';

/**
 * Back-office table: search, filter tabs, sortable columns, pagination and
 * clickable rows. Wide tables scroll inside their own box on small screens.
 *
 * @param {Object} props
 * @param {{key: string, header: string, render?: (row) => any, align?: 'right', sort?: (row) => any, className?: string}[]} props.columns
 * @param {Object[]} [props.rows]
 * @param {boolean} [props.loading]
 * @param {(row) => string} [props.searchText] Text to match the search box against
 * @param {string} [props.searchPlaceholder]
 * @param {{value: string, label: string, test?: (row) => boolean}[]} [props.filters] Tabs; `test` omitted = all rows
 * @param {(row) => void} [props.onRowClick]
 * @param {(row) => string} [props.rowKey]
 * @param {number} [props.pageSize=10]
 * @param {import('react').ReactNode} [props.toolbar] Extra controls beside the search box
 * @param {string} [props.empty] Empty-state title
 * @param {number} [props.minWidth=720]
 */
export default function DataTable({ columns, rows = [], loading = false, searchText, searchPlaceholder = 'Search', filters, onRowClick, rowKey = (r) => r.id, pageSize = 10, toolbar, empty = 'Nothing to show', minWidth = 720 }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(filters?.[0]?.value ?? 'all');
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(1);
  const q = useDebounce(query, 200).trim().toLowerCase();

  const counts = useMemo(() => Object.fromEntries((filters ?? []).map((f) => [f.value, f.test ? rows.filter(f.test).length : rows.length])), [filters, rows]);
  const list = useMemo(() => {
    const f = filters?.find((x) => x.value === filter);
    let out = rows.filter((r) => (!f?.test || f.test(r)) && (!q || !searchText || searchText(r).toLowerCase().includes(q)));
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      const get = col?.sort ?? ((r) => r[sort.key]);
      out = [...out].sort((a, b) => {
        const x = get(a);
        const y = get(b);
        return (x > y ? 1 : x < y ? -1 : 0) * sort.dir;
      });
    }
    return out;
  }, [rows, filters, filter, q, searchText, sort, columns]);
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(page, pages);
  const shown = list.slice((current - 1) * pageSize, current * pageSize);

  const toggleSort = (key) => {
    setSort((s) => (s?.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));
    setPage(1);
  };

  return (
    <div className="space-y-md">
      {(filters || searchText || toolbar) && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-md">
          {filters ? <Tabs value={filter} onChange={(v) => { setFilter(v); setPage(1); }} tabs={filters.map((f) => ({ value: f.value, label: `${f.label} (${counts[f.value] ?? 0})` }))} /> : <span />}
          <div className="flex flex-col sm:flex-row gap-sm sm:items-center">
            {toolbar}
            {searchText && (
              <div className="relative sm:w-72" role="search">
                <label className="sr-only" htmlFor={`dt-${columns[0].key}`}>{searchPlaceholder}</label>
                <Icon name="search" className="absolute left-md top-1/2 -translate-y-1/2 text-title-md text-logo-slate" />
                <input id={`dt-${columns[0].key}`} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder={searchPlaceholder} className="w-full rounded-full border border-border bg-surface pl-[44px] pr-lg py-sm font-body text-body-sm focus:border-primary focus:ring-0" />
              </div>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-64" />
      ) : list.length === 0 ? (
        <EmptyState icon="search_off" title={q ? 'No matches' : empty} />
      ) : (
        <div className="bg-surface border border-border rounded-md overflow-x-auto relative">
          <table className="w-full text-left font-body text-body-sm" style={{ minWidth }}>
            <thead className="bg-muted/50 font-label text-label text-logo-slate">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined} className={cx('px-lg py-md font-normal whitespace-nowrap', c.align === 'right' && 'text-right')}>
                    {c.sort !== false && c.header ? (
                      <button type="button" onClick={() => toggleSort(c.key)} className={cx('inline-flex items-center gap-[2px] hover:text-on-surface', c.align === 'right' && 'flex-row-reverse')}>
                        {c.header}
                        <Icon name={sort?.key === c.key ? (sort.dir === 1 ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'} className="text-[14px]" />
                      </button>
                    ) : c.header || <span className="sr-only">Actions</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((r) => (
                <tr
                  key={rowKey(r)}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter') onRowClick(r); } : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cx(onRowClick && 'cursor-pointer hover:bg-muted/40 focus-visible:bg-muted/60 focus-visible:outline-none transition-colors duration-state-change')}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={cx('px-lg py-md align-middle', c.align === 'right' && 'text-right tabular-nums', c.className)}>{c.render ? c.render(r) : r[c.key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-sm">
          <p className="font-label text-label text-logo-slate tabular-nums">{(current - 1) * pageSize + 1}–{Math.min(current * pageSize, list.length)} of {list.length}</p>
          <Pagination page={current} pages={pages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}

DataTable.propTypes = {
  columns: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string.isRequired, header: PropTypes.string, render: PropTypes.func, align: PropTypes.oneOf(['right']), sort: PropTypes.oneOfType([PropTypes.func, PropTypes.bool]), className: PropTypes.string })).isRequired,
  rows: PropTypes.array,
  loading: PropTypes.bool,
  searchText: PropTypes.func,
  searchPlaceholder: PropTypes.string,
  filters: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.string.isRequired, label: PropTypes.string.isRequired, test: PropTypes.func })),
  onRowClick: PropTypes.func,
  rowKey: PropTypes.func,
  pageSize: PropTypes.number,
  toolbar: PropTypes.node,
  empty: PropTypes.string,
  minWidth: PropTypes.number,
};
