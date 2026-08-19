interface AuroraBackgroundProps {
  className?: string
  variant?: 'default' | 'hero'
}

const GRID_STYLE = {
  backgroundImage:
    'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
  backgroundSize: '48px 48px'
}

/** Layered glow + faint grid used behind hero/full-bleed screens (license gate, onboarding, dashboard). */
export function AuroraBackground({ className = '', variant = 'default' }: AuroraBackgroundProps) {
  if (variant === 'hero') {
    return (
      <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
        <div className="absolute top-1/2 left-[10%] -translate-y-1/2 w-[440px] h-[440px] rounded-full bg-accent-500/35 blur-[110px]" />
        <div className="absolute top-1/2 right-[6%] -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-indigo-400/25 blur-[110px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={GRID_STYLE} />
      </div>
    )
  }

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      <div className="absolute -top-40 -left-32 w-[560px] h-[560px] rounded-full bg-accent-500/35 blur-[120px]" />
      <div className="absolute -bottom-32 -right-24 w-[520px] h-[520px] rounded-full bg-indigo-400/22 blur-[130px]" />
      <div className="absolute inset-0 opacity-[0.05]" style={GRID_STYLE} />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-base-950" />
    </div>
  )
}
