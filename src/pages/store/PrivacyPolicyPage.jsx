import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import PolicyLayout from '../../components/content/PolicyLayout';
import { company } from '../../data/mockSettings';

/** Privacy policy under POPIA (Stitch "Privacy Policy"). The Information Officer is still awaited from Martify. */
export default function PrivacyPolicyPage() {
  usePageTitle('Privacy Policy');
  return (
    <PolicyLayout title="Privacy policy" draft intro="This policy explains what personal information Martify collects, why, and your rights under the Protection of Personal Information Act (POPIA)."
      sections={[
        { id: 'officer', title: 'Who is responsible', body: <p>{company.legalName} (registration {company.registration}) is the responsible party. Our Information Officer is {company.informationOfficer}. Contact: <a href={`mailto:${company.privacyEmail}`} className="text-primary underline">{company.privacyEmail}</a>.</p> },
        { id: 'collect', title: 'What we collect', body: <ul>
          <li>Account details: name, email, mobile number and password (stored encrypted).</li>
          <li>Order details: delivery addresses, Retail Point choice, items bought and support messages.</li>
          <li>Payment status from PayFast. We never see or store your full card number.</li>
          <li>Delivery records: collection checks at Retail Points and proof of delivery (signature, photo, time and location).</li>
          <li>Basic device and usage information, with your consent where cookies are not essential.</li>
        </ul> },
        { id: 'use', title: 'Why we use it', body: <ul>
          <li>To process, deliver and support your orders, and to handle returns and refunds.</li>
          <li>To send order updates by email and SMS, including collection PINs.</li>
          <li>To prevent fraud and keep the marketplace safe.</li>
          <li>To send marketing, only if you opt in. You can opt out at any time.</li>
        </ul> },
        { id: 'share', title: 'Who we share it with', body: <ul>
          <li>The sellers whose products you buy, only what they need to fulfil your order.</li>
          <li>Delivery partners and Retail Points, only what they need to hand over your parcel.</li>
          <li>Service providers such as PayFast (payments), Shipday (deliveries) and our email and SMS providers.</li>
          <li>Authorities, where the law requires it.</li>
        </ul> },
        { id: 'rights', title: 'Your rights', body: <p>You can ask to see, correct or delete your personal information, or object to its use. Download or delete your data from <Link to="/account/profile" className="text-primary underline">your account</Link>, or email us. You may also complain to the Information Regulator.</p> },
        { id: 'security', title: 'Security and retention', body: <p>We protect your information with access controls and encryption, and keep it only as long as needed for the purposes above or as the law requires (for example, tax records).</p> },
      ]} />
  );
}
