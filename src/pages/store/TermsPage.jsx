import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import PolicyLayout from '../../components/content/PolicyLayout';
import { company, settings } from '../../data/mockSettings';
import { formatRand } from '../../utils/format';

/** Terms & conditions (Stitch "Terms & Conditions"). A plain-language draft for Martify's legal review. */
export default function TermsPage() {
  usePageTitle('Terms & Conditions');
  return (
    <PolicyLayout title="Terms & conditions" draft intro={`These terms apply when you use the Martify website, operated by ${company.legalName}.`}
      sections={[
        { id: 'marketplace', title: 'Martify is a marketplace', body: <p>Products are sold by independent, verified sellers. Each product page shows who sells it. Martify takes your payment, arranges delivery and handles returns and support.</p> },
        { id: 'account', title: 'Your account', body: <p>Keep your password private. You are responsible for orders placed from your account.</p> },
        { id: 'prices', title: 'Prices and payment', body: <ul>
          <li>Prices are in South African rand and include VAT at 15%.</li>
          <li>Payment is made online through PayFast. There is no cash on delivery.</li>
          <li>Your order is confirmed only once PayFast confirms the payment.</li>
        </ul> },
        { id: 'delivery', title: 'Delivery and collection', body: <p>Delivery is free on orders of {formatRand(settings.freeDeliveryThreshold)} or more. See the <Link to="/delivery-policy" className="text-primary underline">delivery policy</Link> for fees, Retail Point collection and hold periods.</p> },
        { id: 'returns', title: 'Cancellations and returns', body: <p>See the <Link to="/returns-policy" className="text-primary underline">returns policy</Link>. Nothing in these terms limits your rights under the Consumer Protection Act.</p> },
        { id: 'wallet', title: 'Martify wallet', body: <p>Refunds may be credited to your Martify wallet if you choose. Wallet credit can be used at checkout and cannot be transferred. The wallet balance is limited to {formatRand(settings.walletMaxBalance)}.</p> },
        { id: 'reviews', title: 'Reviews', body: <p>Only customers who bought a product can review it. We may remove reviews that are abusive, off-topic or contain personal information.</p> },
        { id: 'contact', title: 'Contact', body: <p>{company.legalName} · registration {company.registration} · VAT {company.vatNumber} · {company.address}. Email <a href={`mailto:${company.supportEmail}`} className="text-primary underline">{company.supportEmail}</a>.</p> },
      ]} />
  );
}
