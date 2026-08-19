interface StatCardProps {
  label: string
  value: string | number
  icon: string
}

export function StatCard({ label, value, icon }: StatCardProps) {
  return (
    <div className="panel p-5 flex items-center gap-4 transition-colors hover:border-white/[0.12]">
      <div className="w-11 h-11 rounded-xl bg-accent-500/10 ring-1 ring-accent-500/20 text-accent-400 flex items-center justify-center text-xl shrink-0">
        {icon}
      </div>
      <div>
        <div className="text-2xl font-semibold text-zinc-100 leading-none tabular-nums">{value}</div>
        <div className="text-xs text-zinc-500 mt-1.5">{label}</div>
      </div>
    </div>
  )
}
