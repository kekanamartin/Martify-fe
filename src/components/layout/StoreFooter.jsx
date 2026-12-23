import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import Logo from '../ui/Logo';

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      ['/shop', 'All Products'], ['/deals/today', "Today's Deals"], ['/deals/one-day-only', 'One Day Only'],
      ['/best-sellers', 'Best Sellers'], ['/new-arrivals', 'New Arrivals'], ['/special-offers', 'Special Offers'],
    ],
  },
  {
    title: 'Marketplace',
    links: [['/sell-on-martify', 'Sell on Martify'], ['/vendors', 'Featured Vendors'], ['/compare', 'Compare Products'], ['/retail-points', 'Retail Points']],
  },
  {
    title: 'Support',
    links: [['/track-order', 'Track Order'], ['/help', 'Help Centre / FAQs'], ['/contact', 'Contact Us'], ['/delivery-policy', 'Delivery Policy'], ['/returns-policy', 'Returns & Refunds']],
  },
  {
    title: 'Company',
    links: [['/about', 'About Us'], ['/terms', 'Terms & Conditions'], ['/privacy', 'Privacy Policy'], ['/staff/login', 'Staff portal']],
  },
];

/**
 * Midnight-navy footer from the Stitch home screen. On phones the link columns
 * collapse into an accordion (DESIGN.md responsive guidance).
 */
export default function StoreFooter() {
  const [openCol, setOpenCol] = useState(null);
  return (
    <footer className="w-full bg-secondary text-on-secondary">
      {/* Promise bar: crimson slogan block + cobalt trust items (colours from the logo) */}
      <div className="flex flex-col lg:flex-row">
        <p className="flex items-center gap-md bg-tertiary text-on-tertiary px-xl lg:px-3xl py-lg font-display italic text-title-md sm:text-section-display lg:[clip-path:polygon(0_0,100%_0,calc(100%-32px)_100%,0_100%)] lg:pr-[72px] shrink-0">
          <Icon name="shopping_cart" className="text-section-display not-italic" />
          Shop Smart. Live More.
        </p>
        <ul className="flex-1 grid grid-cols-1 sm:grid-cols-3 bg-primary text-on-primary">
          {[['verified_user', 'Secure Shopping'], ['local_shipping', 'Fast Delivery'], ['handshake', 'Trusted Marketplace']].map(([icon, text]) => (
            <li key={text} className="flex items-center justify-center gap-md px-lg py-md font-title text-body-medium sm:border-l first:border-l-0 border-on-primary/25">
              <Icon name={icon} className="text-section-display text-deal" />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl lg:py-3xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2xl pb-2xl border-b border-on-secondary/20">
          <div className="lg:col-span-4 flex flex-col justify-between gap-lg">
            <div>
              <Logo onDark className="mb-md" />
              <p className="font-body text-body-sm text-on-secondary/80 max-w-xs">
                South Africa&apos;s independent marketplace, with home delivery or collection at a Martify Retail Point.
              </p>
            </div>
            <Link to="/retail-points" className="self-start inline-flex items-center gap-sm rounded-xl border border-on-secondary/40 px-lg py-sm font-body text-body-sm text-on-secondary hover:bg-on-secondary/10 transition-colors duration-state-change">
              <Icon name="location_on" className="text-title-md" />
              <span>Find a Retail Point</span>
            </Link>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-4 gap-0 sm:gap-xl">
            {COLUMNS.map((col) => {
              const open = openCol === col.title;
              return (
                <div key={col.title} className="border-b border-on-secondary/15 sm:border-0">
                  <h3 className="font-navigation text-navigation text-on-secondary">
                    <button type="button" className="sm:hidden w-full flex items-center justify-between py-md" aria-expanded={open} onClick={() => setOpenCol(open ? null : col.title)}>
                      {col.title}
                      <Icon name="expand_more" className={`text-title-md transition-transform duration-surface-enter ${open ? 'rotate-180' : ''}`} />
                    </button>
                    <span className="hidden sm:block mb-md">{col.title}</span>
                  </h3>
                  <ul className={`${open ? 'flex' : 'hidden'} sm:flex flex-col gap-sm pb-md sm:pb-0 font-body text-body-sm text-on-secondary/80`}>
                    {col.links.map(([to, label]) => (
                      <li key={to}><Link to={to} className="hover:text-on-secondary hover:underline">{label}</Link></li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-xl flex flex-col sm:flex-row items-center justify-between gap-md font-label text-label text-on-secondary/70 text-center sm:text-left">
          {/* TODO: Replace placeholders with the registered company name, registration and VAT numbers (awaiting Martin). */}
          <p>© 2026 Martify Online Store (Pty) Ltd · Reg. [to be confirmed] · VAT [to be confirmed]</p>
          <p>Prices in ZAR incl. VAT · Home delivery &amp; Retail Point collection</p>
        </div>
      </div>
      <div aria-hidden="true" className="h-1 bg-grad-brand" />
    </footer>
  );
}
