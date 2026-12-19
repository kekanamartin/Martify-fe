import PropTypes from 'prop-types';
import Button from './Button';

/** "Page X of Y" with Previous / Next, as in the Stitch shop screen. */
export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-lg pt-2xl mt-2xl border-t border-border">
      <Button variant="secondary" size="sm" icon="chevron_left" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
      <p className="font-body text-body-sm text-logo-slate tabular-nums">Page {page} of {pages}</p>
      <Button variant="secondary" size="sm" iconRight="chevron_right" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Button>
    </nav>
  );
}

Pagination.propTypes = { page: PropTypes.number.isRequired, pages: PropTypes.number.isRequired, onChange: PropTypes.func.isRequired };
