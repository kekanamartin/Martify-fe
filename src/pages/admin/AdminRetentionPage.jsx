import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import StatCard from '../../components/portal/StatCard';
import { retentionApi } from '../../services/financeApi';

const WHAT = { would_remove: 'Would be removed', removed: 'Removed', kept: 'Kept' };

/** The rules for keeping and deleting data, a safe preview of the never-used-accounts clean-up, and the log of every run. */
export default function AdminRetentionPage() {
  usePageTitle('Data retention');
  const query = useAsync(() => retentionApi.overview(), []);
  const [run, busy] = useAction();
  const preview = async () => { if (await run('preview', () => retentionApi.preview(), (r) => `${r.found} account(s) found. Nothing was deleted.`)) query.reload(); };
  return (
    <PortalPage title="Data retention" description="Order and financial records are kept for the legal period. Accounts opened but never used are removed after a set time."
      actions={<Button icon="search" loading={busy === 'preview'} onClick={preview}>Preview what would be removed</Button>}>
      <AsyncState query={query}>
        {(d) => (
          <div className="space-y-xl">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
              <StatCard icon="receipt_long" label="Order and financial records" value={`${d.rules.financialRecordYears} years`} hint="The database refuses to delete them earlier" />
              <StatCard icon="person_off" label="Never-used accounts" value={`${d.rules.unusedAccountMonths} months`} hint="Never signed in and nothing to keep" />
              <StatCard icon={d.rules.dryRun ? 'visibility' : 'delete_sweep'} label="Nightly clean-up" value={d.rules.dryRun ? 'Test mode' : 'Live'} hint={d.rules.dryRun ? 'Only writes down what it would remove. Change in Commercial Settings.' : 'Removes accounts and logs them'} />
              <StatCard icon="schedule" label="Deletion requests" value={`${d.rules.deletionGraceDays} days`} hint="Waiting time before a customer account is deleted" />
            </div>
            <section aria-labelledby="runs" className="space-y-md">
              <h2 id="runs" className="font-title text-title-md text-on-surface">Clean-up log</h2>
              {d.runs.length === 0 ? <EmptyState icon="history" title="No clean-up has run yet" description="Press the preview button to see what the job would remove." /> : d.runs.map((r) => (
                <details key={r.id} className="rounded-lg border border-outline-variant bg-surface p-md">
                  <summary className="cursor-pointer font-body text-body-md text-on-surface">
                    {r.at} · {r.dryRun ? 'Preview' : 'Real run'} · {r.found} found · {r.removed} removed
                  </summary>
                  <p className="font-body text-body-sm text-logo-slate mt-sm">Accounts opened before {r.cutoff} that never signed in.</p>
                  {r.items.length === 0 ? <p className="font-body text-body-sm mt-sm">Nothing found.</p> : (
                    <ul className="mt-sm space-y-xs font-body text-body-sm">
                      {r.items.map((i) => <li key={i.userId}>{i.email} · {WHAT[i.action] ?? i.action}{i.why ? ` (${i.why})` : ''}</li>)}
                    </ul>
                  )}
                </details>
              ))}
            </section>
          </div>
        )}
      </AsyncState>
    </PortalPage>
  );
}
