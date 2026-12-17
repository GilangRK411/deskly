import dayjs from 'dayjs';
import { jamDesimal } from '../../utils/format.js';

/**
 * WeeklyChart - grafik batang kustom (tanpa library chart) menampilkan
 * durasi kerja 7 hari terakhir. Hari ini ditandai, akhir pekan diredupkan.
 */
export default function WeeklyChart({ data = [], loading }) {
  const maxMenit = Math.max(60, ...data.map((d) => d.menit));
  const hariIni = dayjs().format('YYYY-MM-DD');

  return (
    <div className="px-5 pb-5 pt-4">
      {loading ? (
        <div className="flex h-[168px] items-center justify-center text-xs text-slate-400">Memuat grafik...</div>
      ) : (
        <>
          <div className="flex h-[148px] items-end justify-between gap-1.5 sm:gap-3">
            {data.map((d) => {
              const isHariIni = d.date === hariIni;
              const tinggi = d.menit > 0 ? Math.max(6, (d.menit / maxMenit) * 100) : 3;
              const akhirPekan = ['Sab', 'Min'].includes(d.dayLabel);
              return (
                <div key={d.date} className="group flex h-full w-full flex-col items-center justify-end gap-1.5" title={`${d.dayLabel}, ${dayjs(d.date).format('D MMM')}: ${d.masuk ? `${jamDesimal(d.menit)} jam` : 'Tidak absen'}`}>
                  {d.menit > 0 && (
                    <p className={`text-[10px] font-bold ${isHariIni ? 'text-brand-600' : 'text-slate-400'}`}>
                      {jamDesimal(d.menit)}j
                    </p>
                  )}
                  <div
                    className={`w-full max-w-[34px] rounded-t-lg transition-all duration-300 group-hover:opacity-90 ${
                      !d.masuk
                        ? 'bg-slate-150 bg-slate-200'
                        : isHariIni
                          ? 'bg-gradient-to-t from-brand-600 to-violet-500 shadow-glow'
                          : akhirPekan
                            ? 'bg-slate-300'
                            : 'bg-brand-200 group-hover:bg-brand-300'
                    }`}
                    style={{ height: `${tinggi}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between gap-1.5 border-t border-slate-100 pt-2 sm:gap-3">
            {data.map((d) => {
              const isHariIni = d.date === hariIni;
              return (
                <p
                  key={d.date}
                  className={`w-full text-center text-[10px] font-bold ${isHariIni ? 'text-brand-600' : 'text-slate-400'}`}
                >
                  {d.dayLabel}
                </p>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
