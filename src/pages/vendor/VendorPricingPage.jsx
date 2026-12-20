import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import PromotionEditor from '../../components/portal/PromotionEditor';
import PromotionTable from '../../components/portal/PromotionTable';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { getVendorProducts } from '../../services/vendorApi';
import { shopApi } from '../../services/shopApi';
import { useToast } from '../../context/ToastContext';

/** Vendor › Pricing & promotions: your own promotions on live products. You fund your own discounts. */
export default function VendorPricingPage() {
  usePageTitle('Pricing & Promotions');
  const { toast } = useToast();
  const query = useAsync(() => shopApi.vendorPromotions(), []);
  const products = useAsync(() => getVendorProducts(), []);
  const [editor, setEditor] = useState(null); // { initial? }

  const live = (products.data ?? []).filter((p) => p.statusCode === 'PUBLISHED').map((p) => ({ id: p.id, name: p.name, price: p.price }));
  const searchProducts = async (q) => live.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8);

  const save = async (body) => {
    if (editor.initial) await shopApi.vendorUpdatePromotion(editor.initial.id, body);
    else await shopApi.vendorCreatePromotion(body);
    toast(editor.initial ? 'Promotion saved.' : 'Promotion created.');
    setEditor(null);
    query.reload();
  };
  const start = async (p) => {
    try {
      await shopApi.vendorActivatePromotion(p.id);
      toast('Promotion switched on.');
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };
  const end = async (p) => {
    try {
      await shopApi.vendorEndPromotion(p.id);
      toast('Promotion switched off.');
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  return (
    <PortalPage title="Pricing & promotions" description="Run Today's Deals, One Day Only and Special Offers on your live products. You pay for the discount." actions={<Button icon="add" onClick={() => setEditor({})} disabled={products.loading}>New promotion</Button>}>
      <AsyncState query={query}>
        {({ items }) => items.length === 0
          ? <EmptyState icon="local_offer" title="No promotions yet" action={<Button onClick={() => setEditor({})}>Create your first promotion</Button>}>Promotions appear on the storefront while they are live.</EmptyState>
          : <PromotionTable items={items} onEdit={(p) => setEditor({ initial: p })} onEnd={end} onStart={start} />}
      </AsyncState>
      {editor && <PromotionEditor open onClose={() => setEditor(null)} initial={editor.initial} searchProducts={searchProducts} onSave={save} />}
    </PortalPage>
  );
}
