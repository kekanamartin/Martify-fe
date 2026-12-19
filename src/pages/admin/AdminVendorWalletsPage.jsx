import usePageTitle from '../../hooks/usePageTitle';
import WalletsView from '../../components/portal/WalletsView';

const COLUMNS = [];

/** Vendor wallets (Stitch "Admin Vendor wallets"). */
export default function AdminVendorWalletsPage() {
  usePageTitle('Vendor wallets');
  return <WalletsView type="vendor" title="Vendor wallets" description="Sales clear 7 days after delivery or collection, net of commission and fees." holderLabel="Vendor" extraColumns={COLUMNS} settleLabel="Pay out all cleared balances" />;
}
