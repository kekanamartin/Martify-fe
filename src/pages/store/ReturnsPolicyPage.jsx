import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import PolicyLayout from '../../components/content/PolicyLayout';
import { settings } from '../../data/mockSettings';

/** Returns & refunds policy (Stitch "Returns and Refunds Policy"), using the return windows in store settings. */
export default function ReturnsPolicyPage() {
  usePageTitle('Returns & Refunds Policy');
  const s = settings;
  return (
    <PolicyLayout title="Returns & refunds" draft intro="If something isn't right, you can return it. Faulty goods are covered by your rights under the Consumer Protection Act."
      sections={[
        { id: 'windows', title: 'How long you have', body: <ul>
          <li><strong>Changed your mind:</strong> within {s.changeOfMindReturnDays} days of delivery or collection, unused and in its original packaging.</li>
          <li><strong>Faulty or damaged:</strong> within {s.faultyReturnMonths} months of delivery or collection.</li>
          <li>Some items can't be returned for hygiene or safety reasons; this is shown on the product page.</li>
        </ul> },
        { id: 'how', title: 'How to return', body: <ul>
          <li>Request the return from <Link to="/account/orders" className="text-primary underline">My Orders</Link> and choose a reason. Guests can contact support with their order number.</li>
          <li>Once it is authorised, you get a return code. Take the item and the code to any <Link to="/retail-points" className="text-primary underline">Martify Retail Point</Link>.</li>
          <li>The Retail Point checks the item's condition and gives you a return receipt.</li>
        </ul> },
        { id: 'inspection', title: 'Inspection', body: <p>Returned items go to our distribution centre for inspection. We may refuse a change-of-mind return that has been used or is missing parts, and send it back to you.</p> },
        { id: 'refunds', title: 'Refunds', body: <ul>
          <li>Once the inspection is approved, we refund the original payment method or your Martify wallet, as you chose.</li>
          <li>Card refunds depend on your bank's processing time after we release them.</li>
        </ul> },
        { id: 'cancel', title: 'Cancelling an order', body: <p>You can cancel an order until the seller starts packing it. After that, please return it instead.</p> },
      ]} />
  );
}
