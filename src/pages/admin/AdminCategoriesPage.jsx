import { useMemo, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { deleteCategory, getCategoryTree, saveCategory } from '../../services/adminLive';
import { settings } from '../../data/mockSettings';

/** Flattens the tree into rows with their depth and path. */
function flatten(nodes, depth = 0, path = []) {
  return nodes.flatMap((n) => [{ ...n, depth, path: [...path, n.name].join(' › ') }, ...flatten(n.children, depth + 1, [...path, n.name])]);
}

/**
 * Categories and subcategories (Stitch "Admin Categories"). Unlimited levels, managed
 * without a developer. Commission rates live in Commercial Settings.
 */
export default function AdminCategoriesPage() {
  usePageTitle('Categories');
  const { data, loading, reload } = useAsync(() => getCategoryTree(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const rows = useMemo(() => flatten(data ?? []), [data]);
  const rate = (row) => {
    const root = rows.find((r) => r.depth === 0 && (r.id === row.id || row.path.startsWith(`${r.name} ›`)));
    return settings.commissionRates?.[root?.slug] ?? settings.defaultCommission ?? 12;
  };

  const open = (c, parentId = null) => setForm(c ? { ...c, parentId: c.parentId ?? '' } : { name: '', tagline: '', icon: '', image: '', active: true, sortOrder: 0, parentId: parentId ?? '' });
  const save = async (e) => {
    e.preventDefault();
    if (await run('save', () => saveCategory(form), form.id ? 'Category updated.' : 'Category added. It appears in the store menu.')) {
      setForm(null);
      reload();
    }
  };
  const remove = async () => {
    if (await run('delete', () => deleteCategory(form.id), 'Category deleted.')) {
      setForm(null);
      reload();
    }
  };

  const columns = [
    { key: 'name', header: 'Category', sort: (c) => c.path, render: (c) => <span className="text-on-surface font-medium" style={{ paddingLeft: c.depth * 20 }}>{c.depth > 0 && <span className="text-logo-slate">└ </span>}{c.name}</span> },
    { key: 'slug', header: 'Address', render: (c) => <span className="text-logo-slate tabular-nums">/{c.slug}</span> },
    { key: 'productCount', header: 'Products', align: 'right' },
    { key: 'rate', header: 'Commission', align: 'right', sort: false, render: (c) => `${rate(c)}%` },
    { key: 'active', header: 'Status', render: (c) => <Badge tone={c.active ? 'success' : 'muted'} size="sm">{c.active ? 'Active' : 'Hidden'}</Badge> },
    {
      key: 'edit', header: '', sort: false,
      render: (c) => (
        <span className="flex gap-xs justify-end">
          <Button size="sm" variant="ghost" onClick={() => open(null, c.id)}>Add sub</Button>
          <Button size="sm" variant="ghost" onClick={() => open(c)}>Edit</Button>
        </span>
      ),
    },
  ];

  return (
    <PortalPage
      title="Categories"
      description="The store's category tree, with any number of levels. Switching a category off hides it and everything below it."
      actions={<Button icon="add" onClick={() => open(null)}>Add category</Button>}
    >
      <DataTable columns={columns} rows={rows} loading={loading} searchText={(c) => c.path} searchPlaceholder="Search categories" pageSize={50} />
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? `Edit ${form.name}` : 'Add a category'} size="md">
        {form && (
          <form onSubmit={save} noValidate className="space-y-lg">
            <Field label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            <Field as="select" label="Parent category" value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
              <option value="">None (top level)</option>
              {rows.filter((r) => r.id !== form.id).map((r) => <option key={r.id} value={r.id}>{r.path}</option>)}
            </Field>
            <Field label="Short description (optional)" value={form.tagline ?? ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
              <Field label="Icon name (optional)" value={form.icon ?? ''} onChange={(e) => setForm({ ...form, icon: e.target.value })} hint="A Material Symbols name, e.g. chair" />
              <Field label="Sort order" inputMode="numeric" value={String(form.sortOrder ?? 0)} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
            </div>
            <Field label="Image address (optional)" value={form.image ?? ''} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="/images/interest_home_living.jpg" />
            <Checkbox label="Show in the store" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            <div className="flex flex-wrap justify-between gap-sm">
              {form.id ? <Button variant="danger" loading={busy === 'delete'} onClick={remove}>Delete</Button> : <span />}
              <span className="flex gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'save'}>Save</Button></span>
            </div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
