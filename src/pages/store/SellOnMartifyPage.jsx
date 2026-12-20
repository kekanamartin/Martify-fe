import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { categories } from '../../data/mockCategories';
import { settings } from '../../data/mockSettings';
import { COMMISSION_RATES, PAYOUT_RULES, WAREHOUSE_FEES } from '../../data/mockVendorPortal';
import { formatRand } from '../../utils/format';

const STEPS = [
  ['app_registration', 'Apply', 'Register your business and upload your CIPC registration, director ID, bank confirmation letter and, if registered, your VAT certificate.'],
  ['fact_check', 'Get approved', 'Martify checks your documents. You can list products once you are approved.'],
  ['inventory_2', 'List products', 'Add products with photos, prices and stock. New listings are checked before they go live.'],
  ['payments', 'Get paid weekly', `Sales clear ${PAYOUT_RULES.clearanceDays} days after delivery and are paid weekly to your verified bank account (minimum ${formatRand(PAYOUT_RULES.minimum)}).`],
];

/**
 * Commission by top-level category, from the live category list and public settings
 * (filled at start-up by services/bootstrap.js). This page used to read the admin mock
 * data, whose module crashed when it was first loaded with an empty catalogue cache
 * (for example opening this page straight after signing out), showing "Something went wrong".
 */
function commissionRows() {
  const fallback = (Number(settings.defaultCommission) || 0) / 100;
  return categories
    .map((c) => ({ id: c.id, name: c.name, rate: c.commissionRate ?? COMMISSION_RATES[c.id] ?? fallback }))
    .sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));
}

/** Sell on Martify (Stitch "Shop With Us / Sell on Martify"), with commission and fees from the settings table. */
export default function SellOnMartifyPage() {
  usePageTitle('Sell on Martify');
  const rates = commissionRows();
  return (
    <main className="flex-1">
      <section className="bg-primary text-on-primary">
        <div className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl lg:py-3xl animate-fade-in">
          <span className="inline-flex rounded-full bg-on-primary/10 px-md py-xs font-label text-label mb-md">For South African businesses</span>
          <h1 className="font-display text-hero-display-mobile sm:text-hero-display mb-md max-w-3xl text-balance">Sell to Martify customers, collected nearby or delivered</h1>
          <p className="font-body text-body opacity-90 max-w-xl mb-xl">Commission is charged on each sale, and Martify covers the payment processing fees.</p>
          <div className="flex flex-wrap gap-sm"><Button variant="inverse" size="lg" to="/vendor/register">Apply to sell</Button><Button variant="ghost" size="lg" to="/vendor" className="text-on-primary hover:bg-on-primary/10">Seller sign-in</Button></div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl lg:py-3xl space-y-xl">
        <h2 className="font-display text-section-display">How it works</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-xl">
          {STEPS.map(([icon, title, text], i) => (
            <li key={title} className="stagger-item space-y-sm" style={{ '--i': i }}>
              <span className="w-12 h-12 rounded-full bg-muted inline-flex items-center justify-center text-primary"><Icon name={icon} /></span>
              <h3 className="font-title text-title-md">{i + 1}. {title}</h3>
              <p className="font-body text-body-sm text-logo-slate">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-muted border-y border-border">
        <div className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl lg:py-3xl grid grid-cols-1 lg:grid-cols-2 gap-2xl">
          <div className="space-y-md">
            <h2 className="font-display text-section-display">Two ways to fulfil orders</h2>
            <div className="bg-surface rounded-md border border-border p-lg space-y-xs"><h3 className="font-title text-title-md">You pack and send</h3><p className="font-body text-body-sm text-logo-slate">Keep stock at your premises. When an order comes in, pack it and Martify books the courier collection.</p></div>
            <div className="bg-surface rounded-md border border-border p-lg space-y-xs">
              <h3 className="font-title text-title-md">Martify warehouse</h3>
              <p className="font-body text-body-sm text-logo-slate">Send stock to our Gauteng warehouse and we pick, pack and send each order. Handling is {formatRand(WAREHOUSE_FEES.small)} / {formatRand(WAREHOUSE_FEES.medium)} / {formatRand(WAREHOUSE_FEES.large)} per item (small, medium, large). Storage is free for {WAREHOUSE_FEES.freeStorageDays} days, then {formatRand(WAREHOUSE_FEES.storagePerItemWeek)} per item per week.</p>
            </div>
          </div>
          <div className="space-y-md">
            <h2 className="font-display text-section-display">Commission</h2>
            <div className="bg-surface rounded-md border border-border overflow-hidden">
              <table className="w-full text-left font-body text-body-sm">
                <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr><th scope="col" className="px-lg py-sm font-normal">Category</th><th scope="col" className="px-lg py-sm font-normal text-right">Commission</th></tr></thead>
                <tbody className="divide-y divide-border">{rates.map((c) => <tr key={c.id}><td className="px-lg py-sm">{c.name}</td><td className="px-lg py-sm text-right tabular-nums">{Math.round(c.rate * 100)}%</td></tr>)}</tbody>
              </table>
            </div>
            <p className="font-body text-body-sm text-logo-slate">Current rates by category. Changes to a rate apply to new orders only.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
