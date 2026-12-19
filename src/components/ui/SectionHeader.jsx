import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';

/** Serif section heading with an optional dotted "view all" link (Stitch home page pattern). */
export default function SectionHeader({ title, linkTo, linkLabel, children, as: Tag = 'h2' }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-md mb-xl sm:mb-2xl">
      <div className="flex flex-wrap items-center gap-md">
        <Tag className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">{title}</Tag>
        {children}
      </div>
      {linkTo && (
        <Link to={linkTo} className="font-body text-body-medium text-primary underline decoration-dotted underline-offset-4 hover:text-secondary">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

SectionHeader.propTypes = {
  title: PropTypes.node.isRequired,
  linkTo: PropTypes.string,
  linkLabel: PropTypes.string,
  children: PropTypes.node,
  as: PropTypes.elementType,
};
