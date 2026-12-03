interface Props {
  title: string;
  subtitle?: string;
  value: string | number;
  suffix?: string;
  icon: React.ReactNode;
  accent?: string;
}

export default function StatCard({ title, subtitle, value, suffix, icon, accent = 'bg-blue-600' }: Props) {
  return (
    <div className="panel-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
            {suffix && <span className="ml-1 text-base font-semibold text-emerald-400">{suffix}</span>}
          </p>
          {subtitle && <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${accent}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
