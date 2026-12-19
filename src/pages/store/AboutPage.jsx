import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';

const POINTS = [
  ['verified_user', 'Verified sellers', 'Every seller is checked before they can sell: company registration, ID and bank details.'],
  ['storefront', 'Collect nearby', 'Pick up from a Martify Retail Point near you, or have it delivered to your door.'],
  ['assignment_return', 'Easy returns', 'Return at any Retail Point. Your refund follows once the item is checked.'],
  ['lock', 'Secure payment', 'Pay online through PayFast. Martify never stores your card number.'],
];

/** About Martify (Stitch "About Us"). No unverified figures: vendor and Retail Point counts appear once the network launches. */
export default function AboutPage() {
  usePageTitle('About Us');
  return (
    <main className="flex-1">
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl lg:py-3xl grid grid-cols-1 lg:grid-cols-12 gap-2xl items-center">
        <div className="lg:col-span-6 animate-fade-in">
          <span className="inline-flex items-center rounded-full bg-muted text-primary px-md py-xs font-label text-label mb-md">About Martify</span>
          <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-surface mb-lg text-balance">A South African marketplace, with a collection point down the road</h1>
          <p className="font-body text-body text-logo-slate text-pretty mb-md">Martify brings many verified South African sellers into one store, so you can compare and buy in one checkout. Behind it is our own network of warehouses, a distribution centre and partner shops called Retail Points.</p>
          <p className="font-body text-body text-logo-slate text-pretty">We're starting in Gauteng and growing province by province.</p>
          <div className="flex flex-wrap gap-sm mt-xl"><Button to="/">Start shopping</Button><Button variant="secondary" to="/sell-on-martify">Sell on Martify</Button></div>
        </div>
        <div className="lg:col-span-6 aspect-[4/3] rounded-md overflow-hidden bg-muted">
          <img src="/images/hero_marketplace.jpg" alt="Products from Martify sellers" className="w-full h-full object-cover" />
        </div>
      </section>
      <section className="w-full bg-muted border-y border-border py-2xl lg:py-3xl">
        <ul className="max-w-7xl mx-auto px-lg sm:px-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-xl">
          {POINTS.map(([icon, title, text], i) => (
            <li key={title} className="stagger-item" style={{ '--i': i }}>
              <Icon name={icon} className="text-primary text-[32px] mb-sm" />
              <h2 className="font-title text-title-md text-on-surface mb-xs">{title}</h2>
              <p className="font-body text-body-sm text-logo-slate">{text}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
