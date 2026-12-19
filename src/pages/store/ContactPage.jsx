import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAction from '../../hooks/useAction';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import { sendContactMessage } from '../../services/apiStubs';
import { company } from '../../data/mockSettings';

const TOPICS = ['Order or delivery', 'Retail Point collection', 'Returns & refunds', 'Payment', 'Selling on Martify', 'Something else'];

/** Contact us (Stitch "Contact"). Messages become support tickets. */
export default function ContactPage() {
  usePageTitle('Contact Us');
  const [form, setForm] = useState({ name: '', email: '', topic: TOPICS[0], orderId: '', message: '' });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(null);
  const [run, busy] = useAction();
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email.';
    if (form.orderId && !/^MTF-\d{5}$/i.test(form.orderId.trim())) errs.orderId = 'Order numbers look like MTF-89451.';
    if (form.message.trim().length < 10) errs.message = 'Tell us a little more (10 characters or more).';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = await run('send', () => sendContactMessage(form));
    if (res) setSent(res);
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl lg:py-3xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2xl items-start">
        <section className="lg:col-span-7 bg-surface border border-border rounded-md p-lg sm:p-2xl">
          <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xs">Contact us</h1>
          <p className="font-body text-body-sm text-logo-slate mb-xl">Most answers are in the <Link to="/help" className="text-primary underline">Help Centre</Link>. If not, send us a message.</p>
          {sent ? (
            <div className="space-y-md animate-scale-in" aria-live="polite">
              <p className="flex items-center gap-sm font-title text-title-md text-success"><Icon name="task_alt" />Message sent</p>
              <p className="font-body text-body-sm">Your reference is <strong className="tabular-nums">{sent.ticketId}</strong>. We've emailed a copy to {form.email}.</p>
              <Button variant="secondary" onClick={() => { setSent(null); setForm({ ...form, message: '', orderId: '' }); }}>Send another</Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-lg">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <Field label="Your name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
                <Field type="email" label="Email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
                <Field as="select" label="Topic" value={form.topic} onChange={set('topic')}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</Field>
                <Field label="Order number (optional)" placeholder="MTF-89451" value={form.orderId} onChange={set('orderId')} error={errors.orderId} />
              </div>
              <Field as="textarea" rows={5} label="Message" value={form.message} onChange={set('message')} error={errors.message} />
              <Button type="submit" size="lg" loading={busy === 'send'}>Send message</Button>
            </form>
          )}
        </section>
        <aside className="lg:col-span-5 space-y-md">
          {[
            ['support_agent', 'Customer support', company.supportEmail, `Hours: ${company.supportHours}`],
            ['storefront', 'Selling on Martify', company.sellerEmail, <Link key="s" to="/sell-on-martify" className="text-primary underline">How selling works</Link>],
            ['shield_person', 'Privacy requests', company.privacyEmail, 'For POPIA access or deletion requests'],
          ].map(([icon, title, email, extra]) => (
            <div key={title} className="bg-surface border border-border rounded-md p-lg flex gap-md">
              <Icon name={icon} className="text-primary shrink-0" />
              <div className="min-w-0"><h2 className="font-title text-title-md">{title}</h2><a href={`mailto:${email}`} className="font-body text-body-sm text-primary underline break-all">{email}</a><p className="font-body text-body-sm text-logo-slate">{extra}</p></div>
            </div>
          ))}
        </aside>
      </div>
    </main>
  );
}
