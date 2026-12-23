import Icon from '../ui/Icon';

/** Thin gradient strip above the header with the three Martify promises (desktop only). */
export default function TopStrip() {
  return (
    <div className="hidden md:block bg-grad-strip text-on-primary">
      <div className="max-w-7xl mx-auto px-lg sm:px-xl py-xs flex items-center justify-between gap-lg font-label text-label">
        <p className="font-navigation text-navigation italic">Shop Smart. Live More.</p>
        <ul className="flex items-center gap-xl">
          {[['verified_user', 'Secure shopping'], ['local_shipping', 'Fast delivery'], ['handshake', 'Trusted marketplace']].map(([icon, text]) => (
            <li key={text} className="inline-flex items-center gap-xs">
              <Icon name={icon} className="text-body" />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
