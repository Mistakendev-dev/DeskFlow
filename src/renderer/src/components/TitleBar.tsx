export function TitleBar() {
  return (
    <div className="drag-region h-10 shrink-0 flex items-center px-4 bg-base-950 border-b border-white/[0.04] select-none">
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 rounded-[5px] bg-gradient-to-br from-accent-400 to-accent-600" />
        <span className="text-xs font-semibold tracking-wide text-zinc-400">DeskFlow</span>
      </div>
    </div>
  )
}
