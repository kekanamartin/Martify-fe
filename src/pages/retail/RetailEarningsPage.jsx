import EarningsView from '../../components/finance/EarningsView';

/** Retail Point earnings: R10 (default) per collection and per return, from Settings. */
export default function RetailEarningsPage() {
  return <EarningsView title="Earnings" description="What this Retail Point earns for each parcel collected and each return accepted. Part of a collection fee is taken back when the goods are returned and refunded." />;
}
