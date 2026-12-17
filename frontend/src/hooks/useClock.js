import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import id from 'dayjs/locale/id';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('id');

export const WIB = 'Asia/Jakarta';

/** waktu sekarang dalam zona WIB */
export const nowWib = () => dayjs().tz(WIB);

/** parse string waktu WIB "YYYY-MM-DD HH:mm:ss" menjadi objek dayjs yang benar */
export const parseWib = (str) => (str ? dayjs.tz(str, WIB) : null);

/**
 * useClock - jam live WIB yang memperbarui diri setiap detik.
 * Dipakai di kartu absensi & topbar (konsisten di semua timezone browser).
 */
export function useClock() {
  const [now, setNow] = useState(() => nowWib());

  useEffect(() => {
    const timer = setInterval(() => setNow(nowWib()), 1000);
    return () => clearInterval(timer);
  }, []);

  return {
    now,
    time: now.format('HH:mm:ss'),
    date: now.format('dddd, D MMMM YYYY'),
    dateShort: now.format('D MMM YYYY'),
    hour: now.hour(),
  };
}

export default useClock;
