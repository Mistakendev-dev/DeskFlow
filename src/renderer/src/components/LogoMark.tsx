interface LogoMarkProps {
  size?: number
  rounded?: number
  glow?: boolean
  className?: string
}

/** DeskFlow's mark: four tiles on a gradient square, standing in for arranged app windows. */
export function LogoMark({ size = 40, rounded = 11, glow = false, className = '' }: LogoMarkProps) {
  const gradId = 'deskflow-logo-grad'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={glow ? { filter: 'drop-shadow(0 8px 24px rgba(99,102,241,0.45))' } : undefined}
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8b93ff" />
          <stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx={rounded} fill={`url(#${gradId})`} />
      <rect x="6" y="6" width="9" height="9" rx="2.5" fill="white" />
      <rect x="17" y="6" width="9" height="9" rx="2.5" fill="white" fillOpacity="0.55" />
      <rect x="6" y="17" width="9" height="9" rx="2.5" fill="white" fillOpacity="0.55" />
      <rect x="17" y="17" width="9" height="9" rx="2.5" fill="white" fillOpacity="0.85" />
    </svg>
  )
}
