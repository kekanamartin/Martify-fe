import usePageTitle from '../../hooks/usePageTitle';
import WalletsView from '../../components/portal/WalletsView';

const COLUMNS = [{ key: 'collections30', header: 'Collections (30d)', align: 'right' }, { key: 'returns30', header: 'Returns (30d)', align: 'right' }];

/** Retail Point wallets (Stitch "Admin Retail Point wallets"). */
export default function AdminRetailPointWalletsPage() {
  usePageTitle('Retail Point wallets');
  return <WalletsView type="retail-point" title="Retail Point wallets" description="R10 per parcel collected and R10 per return accepted." holderLabel="Retail Point" extraColumns={COLUMNS} settleLabel="Settle Retail Point commission" />;
}
