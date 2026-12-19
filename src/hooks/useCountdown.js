import { useEffect, useState } from 'react';

/**
 * Live countdown to a deadline, used by One Day Only deals.
 * @param {string|number|Date} target
 * @returns {{ hours: string, minutes: string, seconds: string, done: boolean }}
 */
export default function useCountdown(target) {
  const end = new Date(target).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const left = Math.max(0, end - now);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    hours: pad(Math.floor(left / 3_600_000)),
    minutes: pad(Math.floor((left % 3_600_000) / 60_000)),
    seconds: pad(Math.floor((left % 60_000) / 1000)),
    done: left === 0,
  };
}
