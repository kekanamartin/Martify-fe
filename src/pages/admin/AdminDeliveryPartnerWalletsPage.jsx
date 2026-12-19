import usePageTitle from '../../hooks/usePageTitle';
import WalletsView from '../../components/portal/WalletsView';

const COLUMNS = [{ key: 'deliveries30', header: 'Deliveries (30d)', align: 'right' }];

/** Delivery partner wallets (Stitch "Admin Delivery partner wallets"). */
export default function AdminDeliveryPartnerWalletsPage() {
  usePageTitle('Delivery partner wallets');
  return <WalletsView type="delivery-partner" title="Delivery partner wallets" description="Driver earnings per delivery. Rates follow the Shipday price list once it arrives." holderLabel="Driver" extraColumns={COLUMNS} settleLabel="Settle driver earnings" />;
}
