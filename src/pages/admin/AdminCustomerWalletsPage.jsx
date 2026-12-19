import usePageTitle from '../../hooks/usePageTitle';
import WalletsView from '../../components/portal/WalletsView';

const COLUMNS = [];

/** Customer wallets (Stitch "Admin Customer wallets"). */
export default function AdminCustomerWalletsPage() {
  usePageTitle('Customer wallets');
  return <WalletsView type="customer" title="Customer wallets" description="Refund credits and goodwill credits. Top-ups stay off until the Reserve Bank replies; balances are capped at R20 000." holderLabel="Customer" extraColumns={COLUMNS} />;
}
