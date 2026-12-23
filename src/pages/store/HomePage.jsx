import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import SectionHeader from '../../components/ui/SectionHeader';
import Skeleton from '../../components/ui/Skeleton';
import ProductGrid from '../../components/ecommerce/ProductGrid';
import HeroSlider from '../../components/home/HeroSlider';
import PromoRow from '../../components/home/PromoRow';
import CategoryTiles from '../../components/home/CategoryTiles';
import DealsBlock from '../../components/home/DealsBlock';
import { ACCENT_CLASS, HERO_SLIDES, PROMO_BANNERS, SLIDER_SETTINGS, accentFor } from '../../data/homeTheme';
import { getCategories, getProducts, getVendors, subscribeNewsletter } from '../../services/apiStubs';
import { promotionProducts, shopApi } from '../../services/shopApi';
import { featuredInterests } from '../../data/mockCategories';
import { settings } from '../../data/mockSettings';
import { useToast } from '../../context/ToastContext';

/** Shelf of products loaded from the API. */
function ProductShelf({ params, count = 4 }) {
  const { data, loading } = useAsync(() => getProducts({ ...params, pageSize: count }), [params.collection, params.sort]);
  if (!loading && !data?.items?.length) return <p className="font-body text-body-sm text-logo-slate">New products are on the way.</p>;
  return <ProductGrid products={data?.items ?? []} loading={loading} skeletons={count} />;
}

/**
 * Home page: colourful hero mosaic (one large banner + small promo cards), coloured category tiles,
 * Deals of the day with a countdown, shop by interest, best sellers, new arrivals, featured vendors,
 * brand story and newsletter sign-up. Placeholder banner and card content lives in src/data/homeTheme.js.
 */
export default function HomePage() {
  usePageTitle('Home');
  const { toast } = useToast();
  const categories = useAsync(() => getCategories(), []);
  const promos = useAsync(() => shopApi.promotions(), []);
  const dealProducts = promotionProducts(promos.data?.items.filter((p) => p.type === 'TODAYS_DEAL') ?? []);
  const offerProducts = promotionProducts(promos.data?.items.filter((p) => p.type === 'SPECIAL_OFFER') ?? []);
  const oneDayPromos = promos.data?.items.filter((p) => p.type === 'ONE_DAY_ONLY') ?? [];
  const oneDayProducts = promotionProducts(oneDayPromos);
  const oneDayEnds = oneDayPromos.map((p) => p.endsAt).sort()[0];
  const vendors = useAsync(() => getVendors({ featured: true }), []);
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  const interests = (categories.data ?? []).filter((c) => featuredInterests.includes(c.id));
  // Banner and section switches come from Admin → Website Settings.
  const banner = (settings.banners ?? []).find((b) => b.active !== false);
  const slides = HERO_SLIDES.map((sl, i) => (i === 0 && banner ? { ...sl, title: banner.title ?? sl.title, text: banner.subtitle ?? sl.text, label: settings.homepage?.announcement || sl.label, cta: { label: banner.ctaLabel ?? sl.cta.label, to: banner.ctaUrl ?? sl.cta.to }, ...(banner.image ? { image: banner.image } : {}) } : sl));
  const show = { showCategories: true, showFeatured: true, showNewArrivals: true, showBestSellers: true, showFeaturedVendors: true, showNewsletter: true, ...settings.homepage };

  const subscribe = async (e) => {
    e.preventDefault();
    if (!consent) {
      toast('Please tick the box to agree to marketing emails.', { tone: 'error' });
      return;
    }
    setSubscribing(true);
    try {
      await subscribeNewsletter(email);
      toast('You are subscribed. Look out for One Day Only drops in your inbox.');
      setEmail('');
      setConsent(false);
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <main className="flex-1">
      <h1 className="sr-only">Martify Online Store: shop South Africa's independent sellers</h1>
      {/* Banner slider + three promo cards. Content (placeholder) lives in src/data/homeTheme.js; a banner saved in Website Settings overrides slide 1. */}
      <div className="max-w-7xl mx-auto px-lg sm:px-xl pt-lg sm:pt-xl space-y-md sm:space-y-lg">
        <HeroSlider
          slides={slides}
          intervalMs={SLIDER_SETTINGS.intervalMs}
          ariaLabel={SLIDER_SETTINGS.ariaLabel}
        />
        <PromoRow items={PROMO_BANNERS} />
      </div>

      {/* Coloured category tiles */}
      {show.showCategories && (
        <section className="max-w-7xl mx-auto px-lg sm:px-xl pt-xl sm:pt-2xl">
          <SectionHeader title="Shop by category" linkTo="/shop" linkLabel="Shop all products" />
          <CategoryTiles categories={categories.data ?? []} loading={categories.loading} />
        </section>
      )}

      {/* Deals of the day: live deals first, then Today's Deals */}
      {(promos.loading || dealProducts.length > 0 || oneDayProducts.length > 0) && (
        <DealsBlock
          products={(oneDayProducts.length ? oneDayProducts : dealProducts).slice(0, 4)}
          endsAt={oneDayProducts.length ? oneDayEnds : undefined}
          loading={promos.loading && !promos.data}
        />
      )}

      {/* Shop by Interest: 4-Column Editorial Grid */}
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-xl sm:py-2xl">
        <SectionHeader title="Shop by interest" linkTo="/shop" linkLabel="Explore all categories" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md sm:gap-xl items-stretch">
          {categories.loading
            ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[4/5]" />)
            : interests.map((c, i) => (
                <Link key={c.id} to={`/category/${c.id}`} className={`group stagger-item flex flex-col rounded-xl bg-surface p-sm shadow-card transition-[transform,box-shadow] duration-state-change hover:-translate-y-0.5 hover:shadow-lift ${ACCENT_CLASS[accentFor(c.id, i)]}`} style={{ '--i': i }}>
                  <div className="w-full aspect-[4/5] rounded-lg overflow-hidden bg-acc-soft mb-md sm:mb-lg">
                    <img src={c.image} alt="" loading="lazy" width="400" height="500" className="img-zoom w-full h-full object-cover" />
                  </div>
                  <h3 className="px-xs font-title text-body-medium sm:text-title-md text-on-surface group-hover:text-primary transition-colors duration-state-change">{c.name}</h3>
                  <p className="px-xs pb-xs font-body text-body-sm text-logo-slate mt-xs line-clamp-2">{c.tagline}</p>
                </Link>
              ))}
        </div>
      </section>

      {show.showFeatured && (
        <section className="max-w-7xl mx-auto px-lg sm:px-xl py-xl">
          <SectionHeader title="Featured products" linkTo="/shop" linkLabel="Shop all" />
          <ProductShelf params={{ collection: 'featured', sort: 'featured' }} />
        </section>
      )}

      {offerProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl sm:py-3xl">
          <SectionHeader title="Special Offers" linkTo="/special-offers" linkLabel="See all offers" />
          <ProductGrid products={offerProducts.slice(0, 4)} />
        </section>
      )}

      {/* Best Sellers */}
      {show.showBestSellers && (
        <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl sm:py-3xl">
          <SectionHeader title="Best sellers" linkTo="/best-sellers" linkLabel="See the top 50" />
          <ProductShelf params={{ sort: 'best-selling' }} />
        </section>
      )}

      {/* New Arrivals */}
      {show.showNewArrivals && (
        <section className="max-w-7xl mx-auto px-lg sm:px-xl pb-2xl sm:pb-3xl">
          <SectionHeader title="New arrivals" linkTo="/new-arrivals" linkLabel="See what's new" />
          <ProductShelf params={{ sort: 'newest' }} />
        </section>
      )}

      {/* Featured Vendors */}
      <section className="max-w-7xl mx-auto px-lg sm:px-xl pb-2xl sm:pb-3xl">
        <SectionHeader title="Featured vendors" linkTo="/vendors" linkLabel="Meet all vendors" />
        <div className="flex gap-md sm:gap-xl overflow-x-auto scrollbar-none -mx-lg px-lg sm:mx-0 sm:px-0 snap-x">
          {(vendors.data ?? []).map((v, i) => (
            <Link key={v.id} to={`/vendors/${v.id}`} className="group stagger-item snap-start shrink-0 w-[240px] sm:w-[260px] rounded-md border border-border overflow-hidden hover:border-primary transition-colors duration-state-change" style={{ '--i': i }}>
              <div className="h-28 bg-grad-soft overflow-hidden">
                <img src={v.cover} alt="" loading="lazy" className="img-zoom w-full h-full object-cover" />
              </div>
              <div className="p-lg">
                <p className="font-title text-title-md text-on-surface group-hover:text-primary">{v.name}</p>
                <p className="font-label text-label text-logo-slate mt-xs">{v.city}, {v.province}{v.rating > 0 && v.reviewCount > 0 ? <> · ★ {Number(v.rating).toFixed(1)}</> : null}</p>
                <p className="font-body text-body-sm text-logo-slate mt-sm line-clamp-2">{v.tagline}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Full-Bleed Muted Ice-Blue Brand Story Section */}
      <section className="w-full bg-grad-soft text-on-muted py-section">
        <div className="max-w-7xl mx-auto px-lg sm:px-xl">
          <div className="text-center max-w-2xl mx-auto mb-2xl sm:mb-3xl">
            <h2 className="font-display text-hero-display-mobile sm:text-section-display text-on-muted mb-md">Built for vendors, shoppers and local Retail Points</h2>
            <p className="font-body text-body text-logo-slate">Martify brings independent South African vendors together in one marketplace with flexible delivery.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-xl sm:gap-2xl mb-2xl sm:mb-3xl">
            {[
              { icon: 'verified_user', title: 'Verified vendors', text: 'Every seller is approved by Martify before they can list, so you can compare products with confidence.' },
              { icon: 'storefront', title: 'Home delivery or Retail Point', text: 'Choose delivery to your door or collect at a nearby Martify Retail Point with a one-time PIN.' },
              { icon: 'package_2', title: 'Track orders without logging in', text: 'Follow every parcel from the vendor or warehouse to you with your order number and email.' },
            ].map((f, i) => (
              <div key={f.title} className={`text-center px-lg py-xl rounded-xl bg-surface shadow-card ${ACCENT_CLASS[['teal', 'orange', 'purple'][i]]}`}>
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-acc-soft text-acc-deep mb-md">
                  <Icon name={f.icon} className="text-hero-display-mobile" />
                </span>
                <h3 className="font-title text-title-md text-on-muted mb-sm">{f.title}</h3>
                <p className="font-body text-body-sm text-logo-slate text-pretty">{f.text}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-lg">
            <Button variant="secondary" to="/help">Go to Help Centre</Button>
            <Link to="/sell-on-martify" className="font-body text-body-medium text-primary underline decoration-dotted underline-offset-4 hover:text-secondary">Start selling on Martify</Link>
          </div>
        </div>
      </section>

      {/* Email Capture Bar */}
      <section className="w-full bg-surface border-t border-border py-2xl">
        <div className="max-w-3xl mx-auto px-lg sm:px-xl text-center">
          <p className="font-body text-body-medium text-on-surface mb-lg">Get One Day Only drops, restock alerts and new vendor picks in your inbox.</p>
          <form onSubmit={subscribe} className="max-w-lg mx-auto">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-md">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" placeholder="Enter your email address" className="w-full rounded-full bg-surface border border-border px-lg py-sm font-body text-body text-on-surface placeholder:text-logo-slate focus:border-primary focus:ring-0" />
              <Button type="submit" loading={subscribing} className="w-full sm:w-auto shrink-0">Subscribe</Button>
            </div>
            <label className="flex items-start justify-center gap-sm mt-md font-label text-label text-logo-slate text-left">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-[2px] rounded-sm border-border text-primary focus:ring-primary" />
              <span>I agree to receive marketing emails from Martify. I can unsubscribe at any time (see our <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>).</span>
            </label>
          </form>
        </div>
      </section>
    </main>
  );
}
