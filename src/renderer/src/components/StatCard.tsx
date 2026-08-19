interface StatCardProps {
  label: string
  value: string | number
  icon: string
}

export function StatCard({ label, value, icon }: StatCardProps) {
  return (
    <div className="panel p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-accent-500/10 text-accent-400 flex items-center justify-center text-lg">
        {icon}
      </div>
      <div>
        <div className="text-lg font-semibold text-zinc-100 leading-none">{value}</div>
        <div className="text-xs text-zinc-500 mt-1">{label}</div>
      </div>
    </div>
  )
}
