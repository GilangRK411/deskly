/** EmptyState - tampilan saat tabel/list kosong */
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Icon size={26} />
        </div>
      )}
      <h4 className="text-sm font-bold text-slate-700">{title}</h4>
      {description && <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
