import { useEffect, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Switch from '../../components/ui/Switch';
import Skeleton from '../../components/ui/Skeleton';
import { getShippingPreferences, saveShippingPreferences } from '../../services/vendorApi';
import { settings } from '../../data/mockSettings';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

/**
 * Shipping preferences (Stitch "Shipping Preferences") for products the vendor ships
 * themselves. Collection and delivery are done by Shipday drivers; there is no carrier choice.
 */
export default function VendorShippingPage() {
  usePageTitle('Shipping Preferences');
  const { toast } = useToast();
  const [prefs, setPrefs] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { getShippingPreferences().then(setPrefs); }, []);

  if (!prefs) return <PortalPage title="Shipping preferences"><Skeleton className="h-96" /></PortalPage>;
  const set = (k, v) => setPrefs((p) => ({ ...p, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      setPrefs(await saveShippingPreferences(prefs));
      toast('Shipping preferences saved.');
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalPage title="Shipping preferences" description="How and when Shipday collects orders you pack yourself.">
      <form onSubmit={save} noValidate className="space-y-lg">
        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
          <div className="flex items-start gap-md rounded-md bg-muted p-md">
            <Icon name="local_shipping" className="text-title-md text-primary" />
            <p className="font-body text-body-sm text-on-surface">All Martify deliveries and vendor collections are done by Shipday drivers. When you mark an order ready, a driver is booked automatically.</p>
          </div>
          <h2 className="font-title text-title-md text-on-surface">Dispatch times</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-lg">
            <Field type="time" label="Daily order cut-off" value={prefs.dispatchCutoff} onChange={(e) => set('dispatchCutoff', e.target.value)} hint="Orders after this ship the next working day." />
            <Field as="select" label="Handling time" value={prefs.handlingDays} onChange={(e) => set('handlingDays', Number(e.target.value))}>
              {[0, 1, 2, 3].map((d) => <option key={d} value={d}>{d === 0 ? 'Same day' : `${d} working day${d > 1 ? 's' : ''}`}</option>)}
            </Field>
            <Field label="Collection window" value={prefs.collectionWindow} onChange={(e) => set('collectionWindow', e.target.value)} hint="When drivers can collect from you." />
          </div>
        </section>

        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md">
          <h2 className="font-title text-title-md text-on-surface">Delivery options for your products</h2>
          <Switch checked={prefs.homeDeliveryEnabled} onChange={(v) => set('homeDeliveryEnabled', v)} label="Home delivery" description={`Free for customers on orders from R${settings.freeDeliveryThreshold.toLocaleString('en-ZA')}.`} />
          <Switch checked={prefs.retailPointEnabled} onChange={(v) => set('retailPointEnabled', v)} label="Retail Point collection" description={`Parcels up to ${settings.retailPointMaxWeightKg} kg, held for ${settings.retailPointHoldDays} days.`} />
          {err && <p role="alert" className="font-body text-body-sm text-error">{err}</p>}
        </section>

        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md">
          <h2 className="font-title text-title-md text-on-surface">Closed days</h2>
          <p className="font-body text-body-sm text-logo-slate">No collections are booked on these days. Your products stay on sale with a later delivery date.</p>
          <ul className="flex flex-wrap gap-sm">
            {prefs.closedDates.map((d) => (
              <li key={d} className="inline-flex items-center gap-xs rounded-full bg-muted pl-md pr-xs py-xs font-label text-label">
                {formatDate(d)}
                <button type="button" onClick={() => set('closedDates', prefs.closedDates.filter((x) => x !== d))} aria-label={`Remove ${formatDate(d)}`} className="w-6 h-6 inline-flex items-center justify-center rounded-full hover:bg-border"><Icon name="close" className="text-body" /></button>
              </li>
            ))}
          </ul>
          <div className="flex items-end gap-sm max-w-sm">
            <Field type="date" label="Add a closed day" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="flex-1" />
            <Button variant="secondary" disabled={!newDate || prefs.closedDates.includes(newDate)} onClick={() => { set('closedDates', [...prefs.closedDates, newDate].sort()); setNewDate(''); }}>Add</Button>
          </div>
        </section>

        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
          <Field as="textarea" rows={3} label="Packing notes for drivers (optional)" value={prefs.packagingNotes} onChange={(e) => set('packagingNotes', e.target.value)} />
        </section>

        <div className="flex justify-end"><Button type="submit" loading={busy}>Save preferences</Button></div>
      </form>
    </PortalPage>
  );
}
