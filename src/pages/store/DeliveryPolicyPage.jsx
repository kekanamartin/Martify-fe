import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import PolicyLayout from '../../components/content/PolicyLayout';
import { settings } from '../../data/mockSettings';
import { formatRand } from '../../utils/format';

const band = (b, i, list) => (b.maxKg === Infinity ? `Over ${list[i - 1].maxKg} kg` : `Up to ${b.maxKg} kg`);

/** Delivery policy (Stitch "Delivery Policy"). Fees come from the placeholder weight bands until the Shipday price list arrives. */
export default function DeliveryPolicyPage() {
  usePageTitle('Delivery Policy');
  const s = settings;
  return (
    <PolicyLayout title="Delivery policy" draft intro="Martify delivers in Gauteng during the pilot. Choose home delivery or collect from a Martify Retail Point."
      sections={[
        { id: 'options', title: 'Delivery options', body: <ul>
          <li><strong>Home delivery</strong> by a Martify delivery partner, booked through Shipday.</li>
          <li><strong>Retail Point collection</strong> from a nearby partner shop. <Link to="/retail-points" className="text-primary underline">Find a Retail Point</Link>.</li>
        </ul> },
        { id: 'fees', title: 'Delivery fees', body: <>
          <p>Orders of {formatRand(s.freeDeliveryThreshold)} or more (after discounts) deliver free. Otherwise the fee depends on the parcel's weight:</p>
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full min-w-[420px] text-left font-body text-body-sm">
              <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr><th scope="col" className="px-md py-sm font-normal">Parcel weight</th><th scope="col" className="px-md py-sm font-normal text-right">Home delivery</th><th scope="col" className="px-md py-sm font-normal text-right">Retail Point</th></tr></thead>
              <tbody className="divide-y divide-border">
                {s.deliveryBands.map((b, i, list) => <tr key={b.maxKg}><td className="px-md py-sm">{band(b, i, list)}</td><td className="px-md py-sm text-right tabular-nums">{formatRand(b.home)}</td><td className="px-md py-sm text-right tabular-nums">{b.retailPoint == null ? 'Not available' : formatRand(b.retailPoint)}</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="text-logo-slate">Prices include VAT. The table is provisional until our courier rates are final; the fee shown at checkout is the one you pay.</p>
        </> },
        { id: 'retail-points', title: 'Retail Point collection', body: <ul>
          <li>Retail Points take parcels up to {s.retailPointMaxWeightKg} kg. Heavier orders are home delivery only.</li>
          <li>We tell you by SMS and email when your parcel is ready, with a collection PIN. You can also show the QR code in your account.</li>
          <li>Your parcel is held for {s.retailPointHoldDays} days, with reminders on days 1, 4 and 6. Uncollected parcels go back to Martify; contact support to arrange next steps.</li>
          <li>Staff must check your PIN or QR code before handing over the parcel. If someone collects for you, give them the PIN.</li>
        </ul> },
        { id: 'tracking', title: 'Tracking', body: <p>Every shipment has its own tracking number. <Link to="/track-order" className="text-primary underline">Track an order</Link> with your order number and email; you don't need an account. An order from several sellers can arrive in more than one parcel.</p> },
        { id: 'failed', title: 'If we can\'t deliver', body: <p>If a delivery fails, for example because nobody was home or the address couldn't be found, the driver records the reason, we let you know, and you'll see it on the tracking page. Contact support if you need help with what happens next.</p> },
        { id: 'times', title: 'Delivery times', body: <p>Estimated delivery dates are shown at checkout and in your order. They depend on whether the seller ships from a Martify warehouse or sends the order themselves.</p> },
      ]} />
  );
}
