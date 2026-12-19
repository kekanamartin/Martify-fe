import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Checkbox from '../../components/ui/Checkbox';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { commissionRateFor, getVendorProduct, saveVendorProduct, uploadProductImages, validateProduct } from '../../services/vendorApi';
import { categories } from '../../data/mockCategories';
import { settings } from '../../data/mockSettings';
import { WAREHOUSE_FEES } from '../../data/mockVendorPortal';
import { useToast } from '../../context/ToastContext';
import { cx, formatRand } from '../../utils/format';

const EMPTY = {
  name: '', brand: '', categoryId: '', subcategoryId: '', sku: '', barcode: '', description: '',
  price: '', compareAt: '', vendorStock: '', lowStockAt: '5', fulfilment: 'vendor', sizeBand: 'small',
  weightKg: '', dimensions: '', returnable: true, images: [], variantName: '', variantOptions: '',
};
const MAX_IMAGES = 8;

function Section({ title, description, children }) {
  return (
    <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
      <h2 className="font-title text-title-md text-on-surface">{title}</h2>
      {description && <p className="font-body text-body-sm text-logo-slate mb-lg">{description}</p>}
      <div className={description ? '' : 'mt-lg'}>{children}</div>
    </section>
  );
}

/**
 * Add / edit product (Stitch "Add/Edit Product"). New listings go to Martify for
 * review before they appear in the store; edits to live listings publish directly.
 */
export default function VendorProductFormPage() {
  const { productId } = useParams();
  const editing = Boolean(productId);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState(editing ? null : EMPTY);
  const [status, setStatus] = useState('Draft');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const fileRef = useRef(null);
  usePageTitle(editing ? 'Edit product' : 'Add product');

  useEffect(() => {
    if (!editing) return;
    getVendorProduct(productId).then((p) => {
      setStatus(p.status);
      setForm({
        ...EMPTY, id: p.id, name: p.name ?? '', brand: p.brand ?? '', categoryId: p.categoryId ?? '', subcategoryId: p.subcategoryId ?? '',
        sku: p.sku ?? '', barcode: p.barcode ?? '', description: p.description ?? '', price: String(p.price ?? ''), compareAt: p.compareAt ? String(p.compareAt) : '',
        vendorStock: String(p.vendorStock), lowStockAt: String(p.lowStockAt), fulfilment: p.fulfilment, sizeBand: p.sizeBand,
        weightKg: String(p.weightKg ?? ''), dimensions: p.dimensions ?? '', returnable: p.returnable !== false,
        images: (p.images ?? []).map((url) => ({ url, name: url.split('/').pop() })),
        variantName: p.variants?.[0]?.name ?? '', variantOptions: p.variants?.[0]?.options.join(', ') ?? '',
      });
    }).catch(() => setNotFound(true));
  }, [editing, productId]);

  if (notFound) return <PortalPage title="Product not found"><EmptyState icon="inventory_2" title="We couldn't find that product" action={<Button to="/vendor/products">Back to products</Button>} /></PortalPage>;
  if (!form) return <PortalPage title="Edit product"><Skeleton className="h-96" /></PortalPage>;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const category = categories.find((c) => c.id === form.categoryId);
  const price = Number(form.price) || 0;
  const rate = commissionRateFor(form.categoryId);
  const handling = form.fulfilment === 'warehouse' ? WAREHOUSE_FEES[form.sizeBand] : 0;
  const net = Math.max(0, price - price * rate - handling);
  const rpEligible = !(Number(form.weightKg) > settings.retailPointMaxWeightKg);

  // Photos upload straight away; the product keeps their public URLs.
  const addImages = async (files) => {
    const imgs = [...files].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= 5 * 1024 * 1024).slice(0, MAX_IMAGES - form.images.length);
    if (imgs.length < files.length) toast('Use JPG, PNG or WebP images up to 5 MB (8 photos at most).', { tone: 'error' });
    if (!imgs.length) return;
    setUploading(true);
    try {
      const urls = await uploadProductImages(imgs);
      setForm((f) => ({ ...f, images: [...f.images, ...urls.map((url, i) => ({ url, name: imgs[i].name }))].slice(0, MAX_IMAGES) }));
      setErrors((e) => ({ ...e, images: undefined }));
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setUploading(false);
    }
  };
  const moveImage = (i, dir) => setForm((f) => {
    const imgs = [...f.images];
    [imgs[i], imgs[i + dir]] = [imgs[i + dir], imgs[i]];
    return { ...f, images: imgs };
  });

  const save = async (publish) => {
    const errs = publish ? validateProduct(form) : {};
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast('Please fix the highlighted fields.', { tone: 'error' });
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setSaving(publish ? 'publish' : 'draft');
    try {
      const variants = form.variantName.trim() && form.variantOptions.trim() ? [{ name: form.variantName.trim(), options: form.variantOptions.split(',').map((s) => s.trim()).filter(Boolean) }] : [];
      const saved = await saveVendorProduct({ ...form, images: form.images.map((i) => i.url), variants }, { publish });
      toast(saved.status === 'Pending review' ? 'Sent to Martify for review. We will email you when it is live.' : saved.status === 'Published' ? 'Changes are live in the store.' : 'Draft saved.');
      navigate('/vendor/products');
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) setErrors(err.fields);
      toast(err.message, { tone: 'error' });
      setSaving(null);
    }
  };

  return (
    <PortalPage
      crumbs={[{ label: 'Products', to: '/vendor/products' }, { label: editing ? 'Edit' : 'New product' }]}
      title={editing ? form.name || 'Edit product' : 'Add a product'}
      description={editing ? `SKU ${form.sku}` : 'New products are checked by Martify before they go live.'}
      actions={editing && <StatusBadge status={status} />}
    >
      <form onSubmit={(e) => { e.preventDefault(); save(true); }} noValidate className="space-y-lg">
        <Section title="Basic information">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <Field className="sm:col-span-2" label="Product title" value={form.name} onChange={set('name')} error={errors.name} maxLength={120} required />
            <Field label="Brand" value={form.brand} onChange={set('brand')} />
            <Field as="select" label="Category" value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value, subcategoryId: '' }))} error={errors.categoryId} required>
              <option value="">Choose a category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Field>
            <Field as="select" label="Subcategory" value={form.subcategoryId} onChange={set('subcategoryId')} disabled={!category?.subcategories.length}>
              <option value="">{category ? 'Choose a subcategory' : 'Choose a category first'}</option>
              {category?.subcategories.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Field>
            <Field label="SKU (your product code)" value={form.sku} onChange={set('sku')} error={errors.sku} required />
            <Field label="Barcode (EAN, optional)" inputMode="numeric" value={form.barcode} onChange={set('barcode')} error={errors.barcode} hint="Leave blank and Martify prints a barcode label." />
            <Field as="textarea" rows={5} className="sm:col-span-2" label="Description" value={form.description} onChange={set('description')} error={errors.description} hint={`${form.description.trim().length} characters`} required />
          </div>
        </Section>

        <Section title="Photos" description={`Up to ${MAX_IMAGES} photos. The first one is the main image. Square, at least 1000 px, on a plain background works best.`}>
          <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addImages(e.dataTransfer.files); }} className={cx('grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-sm rounded-md border-2 border-dashed p-sm', errors.images ? 'border-error' : 'border-border')}>
            {form.images.map((img, i) => (
              <figure key={img.url + i} className="relative aspect-square rounded overflow-hidden bg-muted group animate-scale-in">
                <img src={img.url} alt={`Product photo ${i + 1}`} className="w-full h-full object-cover" />
                {i === 0 && <span className="absolute top-xs left-xs rounded-full bg-primary text-on-primary px-sm font-label text-[11px]">Main</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-secondary/70 p-[2px]">
                  <button type="button" disabled={i === 0} onClick={() => moveImage(i, -1)} aria-label={`Move photo ${i + 1} earlier`} className="w-7 h-7 inline-flex items-center justify-center text-on-secondary disabled:opacity-30"><Icon name="chevron_left" className="text-body" /></button>
                  <button type="button" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }))} aria-label={`Remove photo ${i + 1}`} className="w-7 h-7 inline-flex items-center justify-center text-on-secondary"><Icon name="delete" className="text-body" /></button>
                  <button type="button" disabled={i === form.images.length - 1} onClick={() => moveImage(i, 1)} aria-label={`Move photo ${i + 1} later`} className="w-7 h-7 inline-flex items-center justify-center text-on-secondary disabled:opacity-30"><Icon name="chevron_right" className="text-body" /></button>
                </div>
              </figure>
            ))}
            {form.images.length < MAX_IMAGES && (
              <button type="button" onClick={() => fileRef.current?.click()} className="aspect-square rounded border border-border inline-flex flex-col items-center justify-center gap-xs text-logo-slate hover:text-primary hover:border-primary">
                <Icon name={uploading ? 'progress_activity' : 'add_photo_alternate'} className={cx('text-title-md', uploading && 'animate-spin')} /><span className="font-label text-label">{uploading ? 'Uploading…' : 'Add photos'}</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { addImages(e.target.files); e.target.value = ''; }} />
          {errors.images && <p className="mt-xs font-label text-label text-error">{errors.images}</p>}
        </Section>

        <Section title="Pricing" description="Prices include VAT if you are VAT registered.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <Field label="Selling price (R)" inputMode="decimal" value={form.price} onChange={set('price')} error={errors.price} required />
            <Field label="Compare-at price (R, optional)" inputMode="decimal" value={form.compareAt} onChange={set('compareAt')} error={errors.compareAt} hint="The 'was' price shown crossed out." />
          </div>
          {price > 0 && (
            <dl className="mt-lg grid grid-cols-2 sm:grid-cols-4 gap-md rounded-md bg-muted p-lg font-body text-body-sm animate-fade-in">
              <div><dt className="font-label text-label text-logo-slate">Selling price</dt><dd className="tabular-nums">{formatRand(price)}</dd></div>
              <div><dt className="font-label text-label text-logo-slate">Commission ({Math.round(rate * 100)}%)</dt><dd className="tabular-nums">−{formatRand(price * rate)}</dd></div>
              <div><dt className="font-label text-label text-logo-slate">Warehouse handling</dt><dd className="tabular-nums">{handling ? `−${formatRand(handling)}` : 'None'}</dd></div>
              <div><dt className="font-label text-label text-logo-slate">You receive</dt><dd className="font-title text-body-medium text-primary tabular-nums">{formatRand(net)}</dd></div>
            </dl>
          )}
        </Section>

        <Section title="Variants (optional)" description="For example Colour: Midnight, Chalk. Stock is shared across options for now.">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-lg">
            <Field label="Option name" placeholder="Colour" value={form.variantName} onChange={set('variantName')} />
            <Field label="Options, separated by commas" placeholder="Midnight, Chalk" value={form.variantOptions} onChange={set('variantOptions')} />
          </div>
          {form.variantOptions && (
            <ul className="mt-md flex flex-wrap gap-xs">
              {form.variantOptions.split(',').map((o) => o.trim()).filter(Boolean).map((o) => <li key={o} className="rounded-full bg-muted px-md py-xs font-label text-label">{o}</li>)}
            </ul>
          )}
        </Section>

        <Section title="Fulfilment & stock">
          <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-md mb-lg">
            <legend className="sr-only">Who ships this product?</legend>
            {[
              { value: 'vendor', icon: 'storefront', title: 'I pack it; Shipday collects', text: 'Orders appear in Incoming Orders for you to pack.' },
              { value: 'warehouse', icon: 'warehouse', title: 'Martify warehouse ships it', text: `Send stock in; R${WAREHOUSE_FEES.small}–R${WAREHOUSE_FEES.large} handling per unit, storage free for ${WAREHOUSE_FEES.freeStorageDays} days.` },
            ].map((o) => (
              <label key={o.value} className={cx('flex items-start gap-md rounded-md border p-lg cursor-pointer transition-colors duration-state-change', form.fulfilment === o.value ? 'border-primary bg-muted/50' : 'border-border hover:border-primary')}>
                <input type="radio" name="fulfilment" value={o.value} checked={form.fulfilment === o.value} onChange={set('fulfilment')} className="mt-1 text-primary focus:ring-primary" />
                <span>
                  <span className="flex items-center gap-xs font-body text-body-medium text-on-surface"><Icon name={o.icon} className="text-title-md text-primary" />{o.title}</span>
                  <span className="block font-body text-body-sm text-logo-slate">{o.text}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-lg">
            <Field label="Stock at your premises" inputMode="numeric" value={form.vendorStock} onChange={set('vendorStock')} hint={form.fulfilment === 'warehouse' ? 'Warehouse stock is counted when it arrives.' : undefined} />
            <Field label="Low-stock alert at" inputMode="numeric" value={form.lowStockAt} onChange={set('lowStockAt')} />
            <Field as="select" label="Size band" value={form.sizeBand} onChange={set('sizeBand')}>
              <option value="small">Small (R{WAREHOUSE_FEES.small} handling)</option>
              <option value="medium">Medium (R{WAREHOUSE_FEES.medium} handling)</option>
              <option value="large">Large (R{WAREHOUSE_FEES.large} handling)</option>
            </Field>
          </div>
        </Section>

        <Section title="Shipping & returns">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <Field label="Packed weight (kg)" inputMode="decimal" value={form.weightKg} onChange={set('weightKg')} error={errors.weightKg} required hint={rpEligible ? 'Up to 20 kg can be collected at Retail Points.' : 'Over 20 kg: home delivery only.'} />
            <Field label="Package size (L × W × H cm)" placeholder="30 × 20 × 15" value={form.dimensions} onChange={set('dimensions')} error={errors.dimensions} />
            <div className="sm:col-span-2">
              <Checkbox label={`Accept change-of-mind returns (${settings.changeOfMindReturnDays} days)`} description={`Faulty goods can always be returned within ${settings.faultyReturnMonths} months.`} checked={form.returnable} onChange={set('returnable')} />
            </div>
          </div>
        </Section>

        <div className="sticky bottom-0 z-10 -mx-lg sm:mx-0 bg-surface/95 backdrop-blur border-t sm:border border-border sm:rounded-md px-lg py-md flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-sm">
          <Button variant="ghost" to="/vendor/products">Cancel</Button>
          <Button variant="secondary" loading={saving === 'draft'} disabled={Boolean(saving) || uploading} onClick={() => save(false)}>Save draft</Button>
          <Button type="submit" loading={saving === 'publish'} disabled={Boolean(saving) || uploading} icon="publish">{status === 'Published' ? 'Save & update store' : 'Submit for review'}</Button>
        </div>
      </form>
    </PortalPage>
  );
}
