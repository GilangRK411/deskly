/**
 * StatCard - kartu ringkasan statistik dengan ikon & warna.
 * tone: brand | emerald | amber | sky
 */
const TONES = {
  brand: { bg: 'bg-brand-50', text: 'text-brand-600' },
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-600' },
  sky: { bg: 'bg-sky-50', text: 'text-sky-600' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-600' },
};

export default function StatCard({ icon: Icon, label, value, sub, tone = 'brand', loading }) {
  const t = TONES[tone] || TONES.brand;
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card transition hover:shadow-card-hover sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        {Icon && (
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.bg} ${t.text}`}>
            <Icon size={17} strokeWidth={2.2} />
          </div>
        )}
      </div>
      {loading ? (
        <div className="mt-2.5 h-8 w-20 animate-pulse rounded-lg bg-slate-100" />
      ) : (
        <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
      )}
      {sub && !loading && <p className="mt-0.5 text-[11px] font-medium text-slate-400">{sub}</p>}
    </div>
  );
}
