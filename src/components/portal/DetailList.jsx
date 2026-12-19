import PropTypes from 'prop-types';

/** Label/value pairs for detail drawers and summary cards. */
export default function DetailList({ items, columns = 2 }) {
  return (
    <dl className={columns === 1 ? 'space-y-sm' : 'grid grid-cols-2 gap-x-lg gap-y-md'}>
      {items.filter(Boolean).map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="font-label text-label text-logo-slate">{label}</dt>
          <dd className="font-body text-body-sm text-on-surface break-words">{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

DetailList.propTypes = { items: PropTypes.array.isRequired, columns: PropTypes.oneOf([1, 2]) };
