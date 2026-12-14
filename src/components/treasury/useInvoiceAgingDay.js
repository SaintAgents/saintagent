import { useEffect, useState } from 'react';
import { localDay } from '@/components/treasury/invoiceData';

export default function useInvoiceAgingDay() {
  const [day, setDay] = useState(localDay);
  useEffect(() => {
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      setDay(localDay());
      const next = new Date();
      next.setHours(24, 0, 0, 0);
      timer = setTimeout(refresh, next.getTime() - Date.now() + 100);
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => { clearTimeout(timer); window.removeEventListener('focus', refresh); };
  }, []);
  return day;
}