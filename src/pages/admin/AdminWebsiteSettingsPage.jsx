import { useEffect, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Switch from '../../components/ui/Switch';
import Skeleton from '../../components/ui/Skeleton';
import { getSettings, saveSettings } from '../../services/adminLive';
import { settings as live } from '../../data/mockSettings';

function Card({ title, description, children }) {
  return (
    <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md">
      <div><h2 className="font-title text-title-md text-on-surface">{title}</h2>{description && <p className="font-body text-body-sm text-logo-slate">{description}</p>}</div>
      {children}
    </section>
  );
}

const SECTIONS = [
  ['showCategories', 'Shop by category'],
  ['showFeatured', 'Featured products'],
  ['showBestSellers', 'Best sellers'],
  ['showNewArrivals', 'New arrivals'],
  ['showFeaturedVendors', 'Featured vendors'],
  ['showNewsletter', 'Newsletter sign-up'],
];

const newBanner = () => ({ id: `b${Date.now().toString(36)}`, title: 'New banner', subtitle: '', image: '/images/hero_marketplace.jpg', ctaLabel: 'Shop now', ctaUrl: '/shop', active: false });

/**
 * Website settings (Stitch "Website & Storefront Settings"): homepage banners, the
 * announcement and which homepage sections show. Saved to the settings table; money
 * rules are under Commercial Settings.
 */
export default function AdminWebsiteSettingsPage() {
  usePageTitle('Website Settings');
  const [state, setState] = useState(null);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState('');
  const [run, busy] = useAction();

  useEffect(() => {
    getSettings()
      .then((rows) => {
        const get = (k) => rows.find((r) => r.key === k)?.value;
        const s = { banners: get('website.banners') ?? [], homepage: get('website.homepage') ?? {} };
        setState(s);
        setSaved(JSON.stringify(s));
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <PortalPage title="Website settings"><p className="font-body text-body text-error">{error}</p></PortalPage>;
  if (!state) return <PortalPage title="Website settings"><Skeleton className="h-96" /></PortalPage>;

  const dirty = JSON.stringify(state) !== saved;
  const setBanner = (i, patch) => setState((s) => ({ ...s, banners: s.banners.map((b, j) => (j === i ? { ...b, ...patch } : b)) }));
  const moveBanner = (i, d) => setState((s) => { const list = [...s.banners]; [list[i], list[i + d]] = [list[i + d], list[i]]; return { ...s, banners: list }; });
  const setHome = (patch) => setState((s) => ({ ...s, homepage: { ...s.homepage, ...patch } }));

  const publish = async () => {
    if (await run('pub', () => saveSettings({ 'website.banners': state.banners, 'website.homepage': state.homepage }), 'Changes are live on the store.')) {
      setSaved(JSON.stringify(state));
      Object.assign(live, { banners: state.banners, homepage: state.homepage });
    }
  };

  return (
    <PortalPage
      title="Website settings"
      description="Homepage banners, the announcement and homepage sections."
      actions={<Button icon="publish" loading={busy === 'pub'} disabled={!dirty} onClick={publish}>{dirty ? 'Publish changes' : 'All changes published'}</Button>}
    >
      <Card title="Announcement" description="Shown as the badge on the homepage banner.">
        <Field label="Message" value={state.homepage.announcement ?? ''} maxLength={110} onChange={(e) => setHome({ announcement: e.target.value })} hint={`${(state.homepage.announcement ?? '').length}/110`} />
      </Card>

      <Card title="Homepage banners" description="The first banner that is switched on is shown on the homepage. Turn a banner off to hide it without deleting it.">
        <ul className="space-y-md">
          {state.banners.map((b, i) => (
            <li key={b.id} className="grid grid-cols-1 md:grid-cols-[160px_1fr_auto] gap-md items-start rounded-md border border-border p-md">
              <img src={b.image} alt="" className="w-full md:w-40 aspect-video object-cover rounded bg-muted" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                <Field label="Title" value={b.title} onChange={(e) => setBanner(i, { title: e.target.value })} />
                <Field label="Image address" value={b.image} onChange={(e) => setBanner(i, { image: e.target.value })} />
                <Field label="Subtitle" value={b.subtitle} onChange={(e) => setBanner(i, { subtitle: e.target.value })} className="sm:col-span-2" />
                <Field label="Button text" value={b.ctaLabel} onChange={(e) => setBanner(i, { ctaLabel: e.target.value })} />
                <Field label="Button link" value={b.ctaUrl} onChange={(e) => setBanner(i, { ctaUrl: e.target.value })} />
              </div>
              <div className="flex md:flex-col items-center gap-sm">
                <Switch checked={b.active !== false} onChange={(v) => setBanner(i, { active: v })} label={<span className="sr-only">Show {b.title}</span>} />
                <button type="button" disabled={i === 0} onClick={() => moveBanner(i, -1)} aria-label={`Move ${b.title} up`} className="w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-muted disabled:opacity-30"><Icon name="arrow_upward" /></button>
                <button type="button" disabled={i === state.banners.length - 1} onClick={() => moveBanner(i, 1)} aria-label={`Move ${b.title} down`} className="w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-muted disabled:opacity-30"><Icon name="arrow_downward" /></button>
                <button type="button" onClick={() => setState((s) => ({ ...s, banners: s.banners.filter((_, j) => j !== i) }))} aria-label={`Delete ${b.title}`} className="w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-muted text-error"><Icon name="delete" /></button>
              </div>
            </li>
          ))}
        </ul>
        <Button variant="secondary" icon="add" onClick={() => setState((s) => ({ ...s, banners: [...s.banners, newBanner()] }))}>Add banner</Button>
      </Card>

      <Card title="Homepage sections" description="Choose which sections the homepage shows.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          {SECTIONS.map(([k, label]) => <Switch key={k} checked={state.homepage[k] !== false} onChange={(v) => setHome({ [k]: v })} label={label} />)}
        </div>
      </Card>
    </PortalPage>
  );
}
