import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useDebounce from '../../hooks/useDebounce';
import Icon from '../../components/ui/Icon';
import { settings } from '../../data/mockSettings';
import { formatRand } from '../../utils/format';

const s = settings;
const FAQ = [
  ['orders', 'local_shipping', 'Orders & delivery', [
    ['How do I track my order?', <>Use <Link to="/track-order" className="text-primary underline">Track order</Link> with your order number (like MTF-89451) and the email you used. You don't need an account.</>],
    ['Why did my order arrive in more than one parcel?', 'Orders from different sellers may ship separately. Each parcel has its own tracking number.'],
    ['How much is delivery?', <>Free on orders of {formatRand(s.freeDeliveryThreshold)} or more. Otherwise the fee depends on weight; see the <Link to="/delivery-policy" className="text-primary underline">delivery policy</Link>.</>],
    ['Can I cancel my order?', 'Yes, from My Orders, until the seller starts packing it. After that you can return it.'],
  ]],
  ['retail', 'storefront', 'Retail Point collection', [
    ['How do I collect my parcel?', 'When it\'s ready we send a collection PIN by SMS and email. Show the PIN or the QR code in your account at the Retail Point.'],
    ['How long will the Retail Point keep my parcel?', `${s.retailPointHoldDays} days. We remind you on days 1, 4 and 6.`],
    ['Can someone else collect for me?', 'Yes. Give them your collection PIN; staff hand the parcel to whoever has the right PIN.'],
    ['Is there a size limit?', `Retail Points take parcels up to ${s.retailPointMaxWeightKg} kg. Heavier orders are delivered to your door.`],
  ]],
  ['returns', 'assignment_return', 'Returns & refunds', [
    ['How long do I have to return something?', `${s.changeOfMindReturnDays} days if you changed your mind (unused, original packaging), or ${s.faultyReturnMonths} months if it's faulty.`],
    ['How do I return an item?', 'Request the return in My Orders. Once it\'s authorised, take the item and your return code to any Retail Point.'],
    ['When do I get my refund?', 'After the item is inspected at our distribution centre. You choose a refund to your card or your Martify wallet.'],
  ]],
  ['payments', 'payments', 'Payments & wallet', [
    ['How can I pay?', 'Online through PayFast (card, instant EFT and other methods PayFast offers). There is no cash on delivery.'],
    ['What is the Martify wallet?', `Refunds can go to your wallet and be used at checkout, together with another payment method. The balance limit is ${formatRand(s.walletMaxBalance)}.`],
  ]],
  ['selling', 'store', 'Selling on Martify', [
    ['How do I become a seller?', <>Apply on <Link to="/sell-on-martify" className="text-primary underline">Sell on Martify</Link>. We check your CIPC registration, ID and bank details before you can sell.</>],
    ['When do sellers get paid?', 'Weekly, for orders delivered at least 7 days earlier, to a verified bank account (minimum R100).'],
  ]],
];

/** Help Centre (Stitch "Help Centre / FAQs"), with answers drawn from store settings so they stay in step. */
export default function HelpCentrePage() {
  usePageTitle('Help Centre');
  const [q, setQ] = useState('');
  const query = useDebounce(q, 200).trim().toLowerCase();
  const groups = useMemo(() => FAQ.map(([id, icon, title, items]) => [id, icon, title, items.filter(([question, a]) => !query || `${question} ${typeof a === 'string' ? a : ''}`.toLowerCase().includes(query))]).filter((g) => g[3].length), [query]);

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-lg sm:px-xl py-2xl lg:py-3xl space-y-2xl">
      <header className="text-center space-y-md">
        <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">How can we help?</h1>
        <label className="relative block max-w-xl mx-auto">
          <span className="sr-only">Search help</span>
          <Icon name="search" className="absolute left-md top-1/2 -translate-y-1/2 text-logo-slate" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, e.g. collection PIN" className="w-full h-12 rounded-full border border-border bg-surface pl-[44px] pr-md font-body text-body focus:border-primary outline-none" />
        </label>
        <nav aria-label="Topics" className="flex flex-wrap justify-center gap-xs">
          {FAQ.map(([id, icon, title]) => <a key={id} href={`#${id}`} className="inline-flex items-center gap-xs rounded-full border border-border px-md py-xs font-label text-label hover:bg-muted"><Icon name={icon} className="text-primary" />{title}</a>)}
        </nav>
      </header>
      {groups.map(([id, icon, title, items]) => (
        <section key={id} id={id} className="scroll-mt-[160px] space-y-sm">
          <h2 className="flex items-center gap-sm font-title text-title-md"><Icon name={icon} className="text-primary" />{title}</h2>
          <div className="bg-surface border border-border rounded-md divide-y divide-border">
            {items.map(([question, answer]) => (
              <details key={question} className="group">
                <summary className="flex items-center justify-between gap-md px-lg py-md min-h-[56px] cursor-pointer list-none font-body text-body-medium">
                  {question}<Icon name="expand_more" className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <div className="px-lg pb-md font-body text-body-sm text-logo-slate">{answer}</div>
              </details>
            ))}
          </div>
        </section>
      ))}
      {!groups.length && <p className="text-center font-body text-body text-logo-slate">No answers match “{q}”.</p>}
      <p className="text-center font-body text-body-sm text-logo-slate">Still stuck? <Link to="/contact" className="text-primary underline">Contact us</Link>.</p>
    </main>
  );
}
