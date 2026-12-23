import PropTypes from 'prop-types';
import { useMemo } from 'react';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import ProductGrid from '../ecommerce/ProductGrid';
import CountdownTimer from '../ecommerce/CountdownTimer';
import { DEALS, endOfTodayISO } from '../../data/homeTheme';

/**
 * "Deals of the day": warm yellow block with a countdown and white product cards.
 * `endsAt` is the earliest end time of the live deals; without one the timer counts down to the end of today (South African time).
 */
export default function DealsBlock({ products, endsAt, loading = false }) {
  const end = useMemo(() => endsAt || endOfTodayISO(), [endsAt]);
  return (
    <section aria-labelledby="deals-title" className="max-w-7xl mx-auto px-lg sm:px-xl py-xl sm:py-2xl">
      <div className="relative overflow-hidden rounded-xl bg-grad-deal p-lg sm:p-xl lg:p-2xl text-deal-ink shadow-card">
        <span aria-hidden="true" className="absolute -left-10 -top-10 w-40 h-40 rounded-full bg-acc-orange/30 blur-2xl" />
        <span aria-hidden="true" className="absolute right-10 -bottom-12 w-48 h-48 rounded-full bg-acc-pink/25 blur-2xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-lg mb-xl">
          <div className="flex items-center gap-md">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-tertiary text-on-tertiary shadow-soft">
              <Icon name="local_fire_department" className="text-section-display" />
            </span>
            <div>
              <h2 id="deals-title" className="font-display text-hero-display-mobile sm:text-section-display text-deal-ink">{DEALS.title}</h2>
              <p className="font-body text-body-sm text-deal-ink/90 text-pretty">{DEALS.text}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-lg">
            <span className="font-navigation text-navigation">Ends in</span>
            <CountdownTimer endsAt={end} tone="deal" />
            <Button variant="primary" to={DEALS.cta.to} iconRight="arrow_forward">{DEALS.cta.label}</Button>
          </div>
        </div>
        <div className="relative">
          <ProductGrid products={products} loading={loading} skeletons={4} />
        </div>
      </div>
    </section>
  );
}

DealsBlock.propTypes = { products: PropTypes.arrayOf(PropTypes.object).isRequired, endsAt: PropTypes.string, loading: PropTypes.bool };
