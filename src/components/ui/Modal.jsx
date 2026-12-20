import PropTypes from 'prop-types';
import Overlay from './Overlay';
import IconButton from './IconButton';
import { cx } from '../../utils/format';

const WIDTHS = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-4xl' };

/**
 * Centred dialog on tablet/desktop; a bottom sheet on phones.
 * @example <Modal open={open} onClose={close} title="Quick view">...</Modal>
 */
export default function Modal({ open, onClose, title, size = 'md', hideTitle = false, padded = true, children, footer }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      label={title}
      align="items-end sm:items-center justify-center sm:p-xl"
      panelClassName={cx('w-full rounded-t-lg sm:rounded-lg max-h-[92vh] flex flex-col', WIDTHS[size])}
      enterClass="animate-slide-up sm:animate-scale-in"
      exitClass="animate-fade-out"
    >
      <div className={cx('flex items-center justify-between gap-md px-xl pt-lg', hideTitle ? 'absolute right-0 top-0 z-10' : 'pb-md border-b border-border')}>
        {!hideTitle && <h2 className="font-title text-title-md text-on-surface">{title}</h2>}
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
      <div className={cx('overflow-y-auto overscroll-contain flex-1', padded && 'p-xl')}>{children}</div>
      {footer && <div className="border-t border-border px-xl py-lg">{footer}</div>}
    </Overlay>
  );
}

Modal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  hideTitle: PropTypes.bool,
  /** Inner padding of the dialog body. Pass false only when the content brings its own padding. */
  padded: PropTypes.bool,
  children: PropTypes.node,
  footer: PropTypes.node,
};
