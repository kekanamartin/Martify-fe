import { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../ui/Icon';
import useDebounce from '../../hooks/useDebounce';
import useClickOutside from '../../hooks/useClickOutside';
import { searchSuggestions } from '../../services/apiStubs';
import { cx, formatRand } from '../../utils/format';

const POPULAR = ['Wireless headphones', 'Stoneware', 'Pour-over kettle', 'Leather tote'];

/**
 * Pill search bar with live suggestions ("searchbar-with-suggestions" in Stitch).
 * Keyboard: ↑/↓ move through suggestions, Enter opens one, Escape closes.
 */
export default function SearchBar({ className, autoFocus = false, onNavigate }) {
  const [params] = useSearchParams();
  const [value, setValue] = useState(params.get('q') ?? '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [results, setResults] = useState({ products: [], categories: [] });
  const debounced = useDebounce(value, 180);
  const navigate = useNavigate();
  const wrapRef = useRef(null);
  const listId = useId();

  useClickOutside(wrapRef, () => setOpen(false), open);

  useEffect(() => {
    let live = true;
    searchSuggestions(debounced).then((r) => live && setResults(r));
    return () => {
      live = false;
    };
  }, [debounced]);

  const options = value.trim()
    ? [
        ...results.categories.map((c) => ({ key: `c-${c.id}`, icon: 'category', label: c.name, hint: 'Category', to: `/category/${c.id}` })),
        ...results.products.map((p) => ({ key: `p-${p.id}`, image: p.images[0], label: p.name, hint: formatRand(p.price), to: `/product/${p.id}` })),
      ]
    : POPULAR.map((term) => ({ key: term, icon: 'trending_up', label: term, to: `/search?q=${encodeURIComponent(term)}` }));

  const go = (to) => {
    setOpen(false);
    setActive(-1);
    onNavigate?.();
    navigate(to);
  };

  const submit = (e) => {
    e.preventDefault();
    if (active >= 0 && options[active]) return go(options[active].to);
    const q = value.trim();
    if (q) go(`/search?q=${encodeURIComponent(q)}`);
    return undefined;
  };

  const onKeyDown = (e) => {
    if (!open && ['ArrowDown', 'ArrowUp'].includes(e.key)) setOpen(true);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className={cx('relative w-full', className)}>
      <form role="search" onSubmit={submit} className={cx('flex items-center w-full rounded-full bg-surface shadow-soft border pl-lg pr-xs py-xs transition-colors duration-state-change ease-state-change', open ? 'border-primary' : 'border-border focus-within:border-primary')}>
        <input
          type="search"
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          aria-label="Search Martify"
          placeholder="Search for headphones, stoneware, kettles..."
          className="w-full min-w-0 bg-transparent border-none p-0 font-body text-body text-on-surface placeholder:text-logo-slate focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button type="button" aria-label="Clear search" onClick={() => setValue('')} className="inline-flex items-center justify-center w-8 h-8 rounded-full text-logo-slate hover:bg-muted shrink-0">
            <Icon name="close" className="text-body" />
          </button>
        )}
        <button type="submit" aria-label="Submit search" className="press inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary shrink-0 hover:bg-secondary">
          <Icon name="search" className="text-title-md" />
        </button>
      </form>

      {open && options.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-50 left-0 right-0 mt-sm rounded-md bg-surface border border-border py-sm shadow-[0_12px_32px_rgba(11,19,43,0.12)] animate-scale-in origin-top">
          {!value.trim() && <li className="px-lg pt-xs pb-sm font-label text-label text-logo-slate" role="presentation">Popular searches</li>}
          {options.map((o, i) => (
            <li
              key={o.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(o.to)}
              onMouseEnter={() => setActive(i)}
              className={cx('px-lg py-sm cursor-pointer flex items-center gap-md', i === active && 'bg-muted')}
            >
              {o.image ? (
                <img src={o.image} alt="" width="36" height="36" className="w-9 h-9 rounded object-cover bg-muted shrink-0" />
              ) : (
                <Icon name={o.icon} className="text-body text-logo-slate" />
              )}
              <span className="flex-1 min-w-0 font-body text-body-sm text-on-surface truncate">{o.label}</span>
              {o.hint && <span className="font-label text-label text-logo-slate tabular-nums shrink-0">{o.hint}</span>}
            </li>
          ))}
          {value.trim() && (
            <li role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => go(`/search?q=${encodeURIComponent(value.trim())}`)} className="px-lg pt-sm mt-xs border-t border-border cursor-pointer font-navigation text-navigation text-primary">
              See all results for “{value.trim()}”
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

SearchBar.propTypes = { className: PropTypes.string, autoFocus: PropTypes.bool, onNavigate: PropTypes.func };
