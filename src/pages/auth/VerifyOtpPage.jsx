import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { sendOtp, verifyOtp } from '../../services/apiStubs';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { homeFor } from '../../app/access';
import { cx } from '../../utils/format';

const LENGTH = 6;
const RESEND_SECONDS = 30;

/**
 * Email and mobile verification with one-time codes (Stitch "Verify OTP").
 * Registration sends the email code. Until Martify has an SMS account, the mobile
 * code is sent by email as well.
 */
export default function VerifyOtpPage() {
  usePageTitle('Verify your account');
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, ready, setUser } = useAuth();
  const channel = user && !user.emailVerified ? 'email' : 'mobile';
  const [digits, setDigits] = useState(Array(LENGTH).fill(''));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [mobileSent, setMobileSent] = useState(false);
  const refs = useRef([]);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // The mobile code is only sent once the email is verified.
  useEffect(() => {
    if (user && channel === 'mobile' && user.mobile && !user.mobileVerified && !mobileSent) {
      setMobileSent(true);
      sendOtp('mobile').catch((err) => setError(err.message));
      setWait(RESEND_SECONDS);
    }
  }, [user, channel, mobileSent]);

  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: '/verify' }} />;
  if (user.emailVerified && (user.mobileVerified || !user.mobile)) return <Navigate to={homeFor(user)} replace />;

  const target = channel === 'email' ? user.email : user.mobile;

  const setAt = (i, v) => {
    const chars = v.replace(/\D/g, '').split('');
    if (!chars.length) {
      setDigits((d) => d.map((x, j) => (j === i ? '' : x)));
      return;
    }
    setDigits((d) => {
      const next = [...d];
      chars.slice(0, LENGTH - i).forEach((c, k) => { next[i + k] = c; });
      return next;
    });
    refs.current[Math.min(i + chars.length, LENGTH - 1)]?.focus();
  };

  const submit = async (e) => {
    e?.preventDefault();
    const code = digits.join('');
    if (code.length < LENGTH) {
      setError('Enter all 6 digits.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await verifyOtp(code, channel);
      setUser(res.user);
      setDigits(Array(LENGTH).fill(''));
      if (channel === 'email' && res.user.mobile && !res.user.mobileVerified) {
        toast('Email verified. Now confirm your mobile number.');
      } else {
        toast('Verified. Your account is ready.');
        navigate(homeFor(res.user), { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setWait(RESEND_SECONDS);
    try {
      await sendOtp(channel);
      toast('A new code is on its way.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-lg sm:px-xl py-2xl lg:py-3xl">
      <form onSubmit={submit} noValidate className="w-full max-w-md bg-surface border border-border rounded-lg p-xl sm:p-2xl lg:p-3xl text-center animate-rise-in">
        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-muted text-primary mb-lg"><Icon name={channel === 'email' ? 'mail' : 'sms'} className="text-section-display" /></span>
        <p className="font-label text-label text-logo-slate mb-xs">Step {channel === 'email' ? 1 : 2} of {user.mobile ? 2 : 1}</p>
        <h1 className="font-display text-section-display text-on-surface mb-xs">{channel === 'email' ? 'Confirm your email' : 'Confirm your mobile'}</h1>
        <p className="font-body text-body-sm text-logo-slate mb-xl">
          We sent a 6-digit code to <strong className="text-on-surface">{target}</strong>.
          {channel === 'mobile' && ' While SMS is being set up, the same code is also emailed to you.'}
        </p>
        <fieldset className="flex justify-center gap-xs sm:gap-sm mb-md">
          <legend className="sr-only">6-digit verification code</legend>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { refs.current[i] = el; }}
              value={d}
              onChange={(e) => setAt(i, e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus(); }}
              onPaste={(e) => { e.preventDefault(); setAt(0, e.clipboardData.getData('text')); }}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={LENGTH}
              aria-label={`Digit ${i + 1}`}
              className={cx('w-11 h-14 sm:w-12 rounded-md border text-center font-title text-title-md tabular-nums focus:ring-0 transition-colors duration-state-change', error ? 'border-error' : d ? 'border-primary' : 'border-border', 'focus:border-primary')}
            />
          ))}
        </fieldset>
        <p role="alert" className="min-h-[20px] font-label text-label text-error mb-md">{error}</p>
        <Button type="submit" block size="lg" loading={loading}>Verify</Button>
        <p className="mt-lg font-body text-body-sm text-logo-slate">
          {wait > 0 ? (
            <>Resend code in <span className="tabular-nums">0:{String(wait).padStart(2, '0')}</span></>
          ) : (
            <button type="button" className="min-h-[44px] text-primary underline decoration-dotted" onClick={resend}>Resend code</button>
          )}
        </p>
        <Button variant="ghost" size="sm" to={homeFor(user)} className="mt-sm">Do this later</Button>
      </form>
    </main>
  );
}
