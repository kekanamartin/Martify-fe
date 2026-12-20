import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import AddressForm from '../../components/ecommerce/AddressForm';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import { shopApi } from '../../services/shopApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

/** Saved delivery addresses with add, edit, remove and set default (from the API). */
export default function DeliveryAddressesPage() {
  usePageTitle('Delivery Addresses');
  const { user } = useAuth();
  const { toast } = useToast();
  const query = useAsync(() => shopApi.addresses(), []);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const remove = async (a) => {
    setBusyId(a.id);
    try {
      await shopApi.deleteAddress(a.id);
      toast(`${a.label} address removed.`);
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const makeDefault = async (a) => {
    setBusyId(a.id);
    try {
      const { id, label, recipient, phone, line1, line2, suburb, city, province, postalCode } = a;
      await shopApi.updateAddress(id, { label, recipient, phone, line1, line2: line2 || undefined, suburb: suburb || undefined, city, province, postalCode, isDefault: true });
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AccountPage title="Delivery Addresses" description="Where we deliver your orders." actions={<Button icon="add" onClick={() => setEditing({})}>Add address</Button>}>
      <AsyncState query={query}>
        {({ items }) => items.length === 0 ? (
          <EmptyState icon="home" title="No saved addresses" action={<Button onClick={() => setEditing({})}>Add your first address</Button>}>Add an address to check out faster.</EmptyState>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {items.map((a) => (
              <li key={a.id} className="bg-surface border border-border rounded-md p-lg flex flex-col justify-between gap-md">
                <div>
                  <p className="font-title text-body-medium text-on-surface mb-xs">{a.label} {a.isDefault && <Badge tone="info" size="sm" className="ml-xs">Default</Badge>}</p>
                  <address className="not-italic font-body text-body-sm text-logo-slate">
                    {a.recipient} · {a.phone}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.suburb && `${a.suburb}, `}{a.city}, {a.province} {a.postalCode}
                  </address>
                </div>
                <div className="flex flex-wrap gap-sm">
                  <Button variant="secondary" size="sm" icon="edit" onClick={() => setEditing(a)}>Edit</Button>
                  {!a.isDefault && <Button variant="secondary" size="sm" loading={busyId === a.id} onClick={() => makeDefault(a)}>Make default</Button>}
                  <Button variant="ghost" size="sm" icon="delete" loading={busyId === a.id} onClick={() => remove(a)}>Remove</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AsyncState>
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit address' : 'New address'} size="md" padded={false}>
        {editing && (
          <div className="p-xl">
            <AddressForm
              initial={editing.id ? editing : undefined}
              defaultRecipient={user ? `${user.firstName} ${user.lastName}` : ''}
              defaultPhone={user?.mobile ?? ''}
              onCancel={() => setEditing(null)}
              onSaved={() => { toast(editing.id ? 'Address updated.' : 'Address added.'); setEditing(null); query.reload(); }}
            />
          </div>
        )}
      </Modal>
    </AccountPage>
  );
}
