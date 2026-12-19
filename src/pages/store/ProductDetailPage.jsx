import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import Breadcrumbs from '../../components/ui/Breadcrumbs';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Rating from '../../components/ui/Rating';
import Skeleton from '../../components/ui/Skeleton';
import Tabs from '../../components/ui/Tabs';
import EmptyState from '../../components/ui/EmptyState';
import QuantityStepper from '../../components/ui/QuantityStepper';
import VariantPicker from '../../components/ecommerce/VariantPicker';
import ProductGrid from '../../components/ecommerce/ProductGrid';
import { getProduct } from '../../services/apiStubs';
import { deliveryFee } from '../../services/pricing';
import { settings } from '../../data/mockSettings';
import { retailPoints } from '../../data/mockRetailPoints';
import { useCart } from '../../context/CartContext';
import { useSaved } from '../../context/SavedContext';
import { cx, discountPercent, formatDate, formatRand } from '../../utils/format';

/** Working days from today, skipping weekends. */
function addWorkingDays(days) {
  const d = new Date();
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return d;
}

function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-2xl lg:gap-3xl" aria-busy="true">
      <div className="md:col-span-6 lg:col-span-7 space-y-md">
        <Skeleton className="w-full aspect-square" />
        <div className="grid grid-cols-4 gap-md">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-square" />)}</div>
      </div>
      <div className="md:col-span-6 lg:col-span-5 space-y-lg">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

/**
 * Product detail (Stitch "Product Detail"): gallery, vendor, price, variant,
 * fulfilment choice, quantity, add to cart, compare/save, overview and specs.
 */
export default function ProductDetailPage() {
  const { productId } = useParams();
  const { data: product, loading, error } = useAsync(() => getProduct(productId), [productId]);
  const { addItem, method, setMethod } = useCart();
  const { isSaved, toggleWishlist, isCompared, toggleCompare } = useSaved();
  const [imageIndex, setImageIndex] = useState(0);
  const [variant, setVariant] = useState(null);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('overview');
  usePageTitle(product?.name ?? 'Product');

  if (error) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="inventory_2" title="Product not found" action={<Button to="/shop">Browse all products</Button>}>It may have sold out or been removed by the vendor.</EmptyState>
      </main>
    );
  }

  const chosen = variant ?? product?.variants[0]?.options[0];
  const off = product ? discountPercent(product.price, product.compareAt) : 0;
  const rpAllowed = product ? product.weightKg <= settings.retailPointMaxWeightKg : true;
  const lineTotal = product ? product.price * qty : 0;
  const homeFee = product ? deliveryFee(product.weightKg * qty, 'home', lineTotal) : 0;
  const rpFee = product && rpAllowed ? deliveryFee(product.weightKg * qty, 'retail-point', lineTotal) : null;
  const activeMethod = rpAllowed ? method : 'home';
  const lowStock = product && product.stock > 0 && product.stock <= 10;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      {loading || !product ? (
        <DetailSkeleton />
      ) : (
        <>
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: product.category.name, to: `/category/${product.category.id}` }, { label: product.name }]} />

          {/* Product Detail 2-Column Split */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2xl lg:gap-3xl items-start mb-3xl">
            {/* Left Gallery */}
            <div className="md:col-span-6 lg:col-span-7 flex flex-col gap-md lg:gap-lg md:sticky md:top-[148px]">
              <div className="relative w-full aspect-square rounded-md overflow-hidden bg-muted border border-border">
                <img key={imageIndex} src={product.images[imageIndex]} alt={`${product.name}, image ${imageIndex + 1} of ${product.images.length}`} className="w-full h-full object-cover animate-fade-in" />
                {off > 0 && <Badge tone="promo" className="absolute top-md left-md md:hidden">Save {off}%</Badge>}
              </div>
              <div className="grid grid-cols-4 gap-md" role="group" aria-label="Product images">
                {product.images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    aria-label={`Show image ${i + 1}`}
                    aria-pressed={i === imageIndex}
                    onClick={() => setImageIndex(i)}
                    className={cx('press aspect-square rounded-md overflow-hidden bg-muted', i === imageIndex ? 'border-2 border-primary' : 'border border-border hover:border-primary')}
                  >
                    <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {/* Right Purchase Panel */}
            <div className="md:col-span-6 lg:col-span-5 flex flex-col gap-xl">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-md mb-sm">
                  <Link to={`/vendors/${product.vendor.id}`} className="font-navigation text-navigation text-primary hover:underline decoration-dotted">{product.vendor.name}</Link>
                  {off > 0 && <Badge tone="promo" className="hidden md:inline-flex tabular-nums">Save {off}%{product.collections.includes('deal') && " · Today's Deal"}</Badge>}
                </div>
                <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-sm">{product.name}</h1>
                <div className="flex flex-wrap items-center gap-sm font-body text-body-sm text-logo-slate">
                  <Rating value={product.rating} showStars />
                  <button type="button" onClick={() => { setTab('reviews'); document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' }); }} className="underline decoration-dotted hover:text-primary tabular-nums">
                    {product.reviewCount} verified reviews
                  </button>
                  <span aria-hidden="true">·</span>
                  {product.stock === 0 ? <span className="text-error">Out of stock</span> : lowStock ? <span className="text-tertiary">Only {product.stock} left</span> : <span className="text-primary">In stock</span>}
                </div>
              </div>

              {/* Pricing */}
              <div className="flex flex-wrap items-baseline gap-md pb-lg border-b border-border">
                <span className="font-title text-section-display text-on-surface tabular-nums">{formatRand(product.price)}</span>
                {product.compareAt && (
                  <>
                    <span className="font-body text-body text-logo-slate line-through tabular-nums">{formatRand(product.compareAt)}</span>
                    <span className="font-label text-label text-tertiary tabular-nums">You save {formatRand(product.compareAt - product.price)}</span>
                  </>
                )}
                <span className="w-full font-label text-label text-logo-slate">
                  {product.vendor.vatRegistered ? 'Price includes 15% VAT.' : 'Vendor is not VAT registered: no VAT charged.'} Sold by {product.vendor.name}.
                </span>
              </div>

              {product.variants[0] && <VariantPicker variant={product.variants[0]} value={chosen} onChange={setVariant} />}

              {/* Fulfilment Options */}
              <fieldset className="flex flex-col gap-sm">
                <legend className="font-navigation text-navigation text-on-surface mb-sm">Delivery or collection</legend>
                {[
                  {
                    value: 'retail-point',
                    title: rpAllowed ? `Collect at a Retail Point — ${rpFee === 0 ? 'Free' : formatRand(rpFee)}` : 'Retail Point collection unavailable',
                    text: rpAllowed ? `${retailPoints[0].readyIn} at ${retailPoints[0].name} and ${retailPoints.length - 1} other Gauteng locations` : `Over ${settings.retailPointMaxWeightKg} kg: home delivery only`,
                    disabled: !rpAllowed,
                  },
                  {
                    value: 'home',
                    title: `Home delivery — ${homeFee === 0 ? 'Free' : formatRand(homeFee)}`,
                    text: `Free over ${formatRand(settings.freeDeliveryThreshold)} · Estimated ${formatDate(addWorkingDays(2), { day: 'numeric', month: 'short' })} – ${formatDate(addWorkingDays(4), { day: 'numeric', month: 'short' })}`,
                  },
                ].map((o) => (
                  <label key={o.value} className={cx('flex items-start gap-md rounded-md border p-md transition-colors duration-state-change', o.disabled ? 'opacity-60 cursor-not-allowed border-border' : 'cursor-pointer', activeMethod === o.value ? 'border-primary bg-muted' : 'border-border bg-surface hover:border-primary')}>
                    <input type="radio" name="fulfilment" value={o.value} checked={activeMethod === o.value} disabled={o.disabled} onChange={() => setMethod(o.value)} className="mt-1 text-primary focus:ring-primary" />
                    <span>
                      <span className="block font-body text-body-medium text-on-surface">{o.title}</span>
                      <span className="block font-body text-body-sm text-logo-slate">{o.text}</span>
                    </span>
                  </label>
                ))}
              </fieldset>

              {/* Quantity + Primary CTA */}
              <div className="flex flex-wrap items-center gap-md">
                <QuantityStepper value={qty} max={Math.max(1, product.stock)} onChange={setQty} />
                <Button icon="shopping_bag" className="flex-1 min-w-[200px]" disabled={product.stock === 0} onClick={() => addItem(product.id, { variant: chosen, qty })}>
                  {product.stock === 0 ? 'Out of stock' : `Add to cart — ${formatRand(lineTotal)}`}
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-lg">
                <button type="button" onClick={() => toggleCompare(product.id)} aria-pressed={isCompared(product.id)} className={cx('inline-flex items-center gap-xs font-body text-body-sm hover:text-primary', isCompared(product.id) ? 'text-primary' : 'text-on-surface')}>
                  <Icon name="compare_arrows" className="text-title-md" />
                  {isCompared(product.id) ? 'In compare list' : 'Add to compare'}
                </button>
                <button type="button" onClick={() => toggleWishlist(product.id)} aria-pressed={isSaved(product.id)} className={cx('inline-flex items-center gap-xs font-body text-body-sm hover:text-tertiary', isSaved(product.id) ? 'text-tertiary' : 'text-on-surface')}>
                  <Icon name="favorite" filled={isSaved(product.id)} className="text-title-md" />
                  {isSaved(product.id) ? 'Saved' : 'Save for later'}
                </button>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-sm rounded-md bg-muted p-lg font-body text-body-sm text-on-surface">
                <li className="flex items-center gap-sm"><Icon name="verified_user" className="text-title-md text-primary" />Verified vendor</li>
                <li className="flex items-center gap-sm"><Icon name="lock" className="text-title-md text-primary" />Secure PayFast checkout</li>
                <li className="flex items-center gap-sm"><Icon name="assignment_return" className="text-title-md text-primary" />{product.returnable ? `${settings.changeOfMindReturnDays}-day change-of-mind returns` : 'Not eligible for change-of-mind return'}</li>
                <li className="flex items-center gap-sm"><Icon name="build" className="text-title-md text-primary" />{settings.faultyReturnMonths}-month faulty-goods cover</li>
              </ul>
            </div>
          </div>

          {/* Overview, specifications and reviews */}
          <section id="details" className="border-t border-border pt-xl scroll-mt-[160px]">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'overview', label: 'Overview' },
                { value: 'specs', label: 'Technical specifications' },
                { value: 'reviews', label: `Reviews (${product.reviewCount})` },
                { value: 'delivery', label: 'Delivery & returns' },
              ]}
              className="mb-xl"
            />
            <div role="tabpanel" key={tab} className="animate-fade-in max-w-3xl">
              {tab === 'overview' && (
                <>
                  <p className="font-body text-body text-logo-slate text-pretty mb-lg">{product.description}</p>
                  <ul className="space-y-sm">
                    {product.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-sm font-body text-body text-on-surface"><Icon name="check_circle" className="text-title-md text-primary mt-[2px]" />{h}</li>
                    ))}
                  </ul>
                </>
              )}
              {tab === 'specs' && (
                <dl className="divide-y divide-border font-body text-body-sm">
                  {[...product.specs, { label: 'SKU', value: product.sku }, { label: 'Barcode', value: product.barcode }, { label: 'Shipping weight', value: `${product.weightKg} kg` }, { label: 'Package size', value: product.dimensions }].map((s) => (
                    <div key={s.label} className="py-sm flex justify-between gap-lg">
                      <dt className="text-logo-slate">{s.label}</dt>
                      <dd className="text-on-surface font-medium text-right tabular-nums">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {tab === 'reviews' && (
                <div className="space-y-lg">
                  <div className="flex items-center gap-lg">
                    <span className="font-display text-hero-display text-on-surface">{product.rating.toFixed(1)}</span>
                    <div>
                      <Rating value={product.rating} showStars />
                      <p className="font-body text-body-sm text-logo-slate">Based on {product.reviewCount} reviews from verified buyers</p>
                    </div>
                  </div>
                  {[
                    { name: 'Thandi M.', when: '2 weeks ago', rating: 5, text: 'Exactly as described and collected from my Retail Point the next day. Really happy.' },
                    { name: 'Pieter v. W.', when: '1 month ago', rating: 4, text: 'Great quality. Delivery took one day longer than estimated but the vendor kept me updated.' },
                  ].map((r) => (
                    <article key={r.name} className="border-t border-border pt-lg">
                      <div className="flex items-center justify-between gap-md mb-xs">
                        <p className="font-title text-body-medium text-on-surface">{r.name} <Badge tone="info" size="sm" className="ml-sm">Verified buyer</Badge></p>
                        <span className="font-label text-label text-logo-slate">{r.when}</span>
                      </div>
                      <Rating value={r.rating} showStars className="mb-sm" />
                      <p className="font-body text-body-sm text-on-surface">{r.text}</p>
                    </article>
                  ))}
                  <p className="font-label text-label text-logo-slate">Only customers who bought this product can review it.</p>
                </div>
              )}
              {tab === 'delivery' && (
                <div className="space-y-md font-body text-body text-logo-slate">
                  <p>Collect free or at a lower fee from a Martify Retail Point (parcels up to {settings.retailPointMaxWeightKg} kg), or choose home delivery. Delivery is free on orders over {formatRand(settings.freeDeliveryThreshold)}.</p>
                  <p>Change your mind within {settings.changeOfMindReturnDays} days of delivery, or return faulty goods within {settings.faultyReturnMonths} months. Drop returns at any Retail Point.</p>
                  <Link to="/delivery-policy" className="text-primary underline decoration-dotted underline-offset-4">Read the delivery policy</Link>
                </div>
              )}
            </div>
          </section>

          {product.related.length > 0 && (
            <section className="border-t border-border mt-3xl pt-2xl">
              <h2 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xl">You may also like</h2>
              <ProductGrid products={product.related} />
            </section>
          )}

          {/* Sticky add-to-cart bar on phones */}
          <div className="md:hidden fixed inset-x-0 bottom-[calc(var(--mf-bottom-nav)+env(safe-area-inset-bottom))] z-30 bg-surface border-t border-border px-lg py-sm flex items-center gap-md animate-slide-up">
            <div className="flex-1 min-w-0">
              <p className="font-label text-label text-logo-slate truncate">{product.name}</p>
              <p className="font-title text-title-md text-on-surface tabular-nums">{formatRand(lineTotal)}</p>
            </div>
            <Button icon="shopping_bag" className="shrink-0 whitespace-nowrap" disabled={product.stock === 0} onClick={() => addItem(product.id, { variant: chosen, qty })}>Add to cart</Button>
          </div>
          <div className="h-20 md:hidden" aria-hidden="true" />
        </>
      )}
    </main>
  );
}
