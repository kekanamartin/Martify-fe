import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';

/** Vendor tile: cover, monogram, location, rating and product count. */
export default function VendorCard({ vendor, index = 0 }) {
  const initials = vendor.name.split(/\s|&/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('');
  return (
    <Link to={`/vendors/${vendor.id}`} className="group stagger-item flex flex-col rounded-md border border-border bg-surface overflow-hidden hover:border-primary transition-colors duration-state-change" style={{ '--i': index }}>
      <div className="h-32 bg-muted overflow-hidden"><img src={vendor.cover} alt="" loading="lazy" className="img-zoom w-full h-full object-cover" /></div>
      <div className="p-lg flex-1 flex flex-col">
        <span className="relative z-10 -mt-[44px] mb-sm w-14 h-14 rounded-full border-4 border-white shadow-soft bg-secondary text-on-secondary inline-flex items-center justify-center font-title text-body-medium" aria-hidden="true">{initials}</span>
        <p className="font-title text-title-md text-on-surface group-hover:text-primary">{vendor.name}</p>
        <p className="font-label text-label text-logo-slate mb-sm">{vendor.city}, {vendor.province}</p>
        <p className="font-body text-body-sm text-logo-slate line-clamp-2 flex-1">{vendor.tagline}</p>
        <p className="flex items-center gap-md mt-md font-label text-label text-on-surface tabular-nums">
          {vendor.rating > 0 && vendor.reviewCount > 0 ? <span className="inline-flex items-center gap-xs"><Icon name="star" filled className="text-body text-primary" />{Number(vendor.rating).toFixed(1)} ({vendor.reviewCount.toLocaleString('en-ZA')})</span> : <span className="text-logo-slate">New on Martify</span>}
          {vendor.productCount != null && <span>{vendor.productCount} products</span>}
        </p>
      </div>
    </Link>
  );
}

VendorCard.propTypes = { vendor: PropTypes.object.isRequired, index: PropTypes.number };
