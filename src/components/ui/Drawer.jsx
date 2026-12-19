import PropTypes from 'prop-types';
import Overlay from './Overlay';
import IconButton from './IconButton';
import { cx } from '../../utils/format';

/**
 * Side panel that slides in from the left or right (cart, mobile menu, filters).
 */
export default function Drawer({ open, onClose, title, side = 'right', width = 'max-w-md', children, footer, headerExtra, padded = false }) {
  const fromRight = side === 'right';
  return (
    <Overlay
      open={open}
      onClose={onClose}
      label={title}
      align={fromRight ? 'justify-end' : 'justify-start'}
      panelClassName={cx('h-full w-[92vw] flex flex-col', width)}
      enterClass={fromRight ? 'animate-slide-in-right' : 'animate-slide-in-left'}
      exitClass={fromRight ? 'animate-slide-out-right' : 'animate-slide-out-left'}
    >
      <div className="flex items-center justify-between gap-md px-xl py-lg border-b border-border">
        <h2 className="font-title text-title-md text-on-surface">{title}</h2>
        <div className="flex items-center gap-xs">
          {headerExtra}
          <IconButton icon="close" label={`Close ${title}`} onClick={onClose} />
        </div>
      </div>
      <div className={cx('flex-1 overflow-y-auto overscroll-contain', padded && 'px-lg sm:px-xl py-lg')}>{children}</div>
      {footer && <div className="border-t border-border px-xl py-lg bg-surface">{footer}</div>}
    </Overlay>
  );
}

Drawer.propTypes = {
  /** Adds standard padding around the body (for forms and detail panels). */
  padded: PropTypes.bool,
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  side: PropTypes.oneOf(['left', 'right']),
  width: PropTypes.string,
  children: PropTypes.node,
  footer: PropTypes.node,
  headerExtra: PropTypes.node,
};
