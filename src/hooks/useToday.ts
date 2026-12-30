import { useEffect, useState } from 'react';
import { getDailyKey } from '@/lib/daily';

/** Today's date, updated when the player comes back to a page left open overnight. */
export function useToday(): string {
  const [today, setToday] = useState(getDailyKey);
  useEffect(() => {
    const refresh = () => setToday(getDailyKey());
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return today;
}
