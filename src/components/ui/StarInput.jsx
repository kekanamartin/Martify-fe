import { useState } from 'react';
import PropTypes from 'prop-types';
import Icon from './Icon';
import { cx } from '../../utils/format';

const LABELS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** 1–5 star picker built on radio inputs (keyboard: arrow keys). */
export default function StarInput({ value, onChange, name = 'rating' }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset className="flex items-center gap-sm">
      <legend className="sr-only">Star rating</legend>
      <div className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer p-[2px]" onMouseEnter={() => setHover(n)}>
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only peer" />
            <span className="sr-only">{n} star{n > 1 ? 's' : ''}, {LABELS[n - 1]}</span>
            <Icon name="star" filled={n <= shown} className={cx('text-[32px] transition-transform duration-state-change peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary rounded-sm', n <= shown ? 'text-primary scale-110' : 'text-border')} />
          </label>
        ))}
      </div>
      <span className="font-label text-label text-logo-slate min-w-[72px]" aria-hidden="true">{shown ? LABELS[shown - 1] : 'Tap to rate'}</span>
    </fieldset>
  );
}

StarInput.propTypes = { value: PropTypes.number.isRequired, onChange: PropTypes.func.isRequired, name: PropTypes.string };
