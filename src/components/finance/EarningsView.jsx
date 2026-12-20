import { useState } from 'react';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../portal/PortalPage';
import AsyncState from '../ui/AsyncState';
import EmptyState from '../ui/EmptyState';
import Tabs from '../ui/Tabs';
import { Balances, Statement } from './FinanceBits';
import { earnings } from '../../services/financeApi';
import usePageTitle from '../../hooks/usePageTitle';

/** Own earnings for a Retail Point or a delivery partner: balances and a statement. Payouts to them are handled by Finance. */
export default function EarningsView({ title, description }) {
  usePageTitle(title);
  const query = useAsync(() => earnings.summary(), []);
  const [pick, setPick] = useState('');
  return (
    <PortalPage title={title} description={description}>
      <AsyncState query={query}>
        {(r) => {
          if (!r.items.length) return <EmptyState icon="payments" title="No earnings yet">Fees you earn will show here.</EmptyState>;
          const cur = r.items.find((x) => (x.id ?? x.label) === pick) ?? r.items[0];
          return (
            <div className="space-y-xl">
              {r.items.length > 1 && <Tabs tabs={r.items.map((x) => ({ value: x.id ?? x.label, label: x.label }))} value={cur.id ?? cur.label} onChange={setPick} />}
              <Balances data={cur} availableHint="Earned and ready" />
              <Statement buckets={false} exportPath="/earnings/statement/export" exportParams={cur.id ? { walletId: cur.id } : undefined} load={(p) => earnings.statement({ ...p, ...(cur.id && { walletId: cur.id }) })} deps={[cur.id]} />
            </div>
          );
        }}
      </AsyncState>
    </PortalPage>
  );
}
