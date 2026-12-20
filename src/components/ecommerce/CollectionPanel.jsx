import { useState } from 'react';
import PropTypes from 'prop-types';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import AsyncState from '../ui/AsyncState';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import QrCode from '../ops/QrCode';
import { customerLogistics } from '../../services/logisticsApi';
import { daysText } from '../ops/status';
import { formatDateTime } from '../../utils/format';

const keyFor = (t) => `mf:collect:${t}`;
const load = (t) => { try { return JSON.parse(sessionStorage.getItem(keyFor(t))); } catch { return null; } };

/**
 * A parcel waiting at a Retail Point: where to go, opening hours, days left and the collection code with its QR.
 * The code is only shown here, to the signed-in owner, after they ask for it (it is never in lists or emails of other people).
 * Asking for it makes a new code, so the older one stops working.
 */
export default function CollectionPanel({ trackingNumber }) {
  const query = useAsync(() => customerLogistics.collection(trackingNumber), [trackingNumber]);
  const [code, setCode] = useState(() => load(trackingNumber));
  const [run, busy] = useAction();
  const show = async () => {
    const r = await run('code', () => customerLogistics.resendCode(trackingNumber));
    if (r) { const c = { code: r.code, qrText: r.qrText }; sessionStorage.setItem(keyFor(trackingNumber), JSON.stringify(c)); setCode(c); }
  };
  return (
    <div className="rounded-md border border-primary/30 bg-muted/50 p-lg space-y-md" data-testid="collection-panel">
      <AsyncState query={query}>
        {(c) => (
          <>
            <div className="flex flex-wrap items-start justify-between gap-md">
              <div>
                <p className="font-title text-body-medium flex items-center gap-xs"><Icon name="storefront" className="text-primary" />Collect at {c.retailPoint.name}</p>
                <p className="font-body text-body-sm text-on-surface">{c.retailPoint.address}</p>
                {c.retailPoint.openingHours && <p className="font-body text-body-sm text-logo-slate">Open: {c.retailPoint.openingHours}</p>}
                {c.retailPoint.phone && <p className="font-body text-body-sm text-logo-slate">Phone: {c.retailPoint.phone}</p>}
              </div>
              {c.status === 'READY' && (c.expired ? <Badge tone="danger">Holding time over</Badge> : <Badge tone="info">{daysText(c.collectBy)}</Badge>)}
            </div>
            {c.status === 'READY' && c.collectBy && <p className="font-body text-body-sm text-logo-slate">Ready since {formatDateTime(c.readyAt)}. Please collect it by {formatDateTime(c.collectBy)}. Bring your phone and a photo ID.</p>}
            {c.status !== 'READY' && <p className="font-body text-body-sm text-logo-slate">The parcel is at the Retail Point but not on the shelf yet. You will get your code when it is ready.</p>}
            {c.locked && <p role="alert" className="font-body text-body-sm text-error">Too many wrong codes were tried, so this parcel is locked until {formatDateTime(c.lockedUntil)}.</p>}
            {c.status === 'READY' && c.expired && <p role="alert" className="font-body text-body-sm text-error">The holding time is over, so the parcel will go back to the sender. Please contact support.</p>}
            {c.status === 'READY' && !c.expired && (
              code ? (
                <div className="flex flex-wrap items-center gap-lg bg-surface rounded-md border border-border p-lg">
                  <QrCode text={code.qrText} label={`QR code for parcel ${trackingNumber}`} size={160} />
                  <div className="space-y-xs">
                    <p className="font-label text-label text-logo-slate">Your collection code</p>
                    <p className="font-display text-section-display tracking-[0.3em] tabular-nums" data-testid="collection-code">{code.code}</p>
                    <p className="font-body text-body-sm text-logo-slate">Show this code or the QR to the Retail Point. Do not share it with anyone else.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-xs">
                  <p className="font-body text-body-sm text-logo-slate">We sent your code by email and SMS when the parcel was ready. Lost it? Show a new one here. The old code will stop working.</p>
                  <Button icon="pin" loading={busy === 'code'} onClick={show}>Show my collection code</Button>
                </div>
              )
            )}
          </>
        )}
      </AsyncState>
    </div>
  );
}
CollectionPanel.propTypes = { trackingNumber: PropTypes.string.isRequired };
