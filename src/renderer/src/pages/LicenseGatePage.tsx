import { useEffect, useState } from 'react'
import { useLicenseStore } from '../stores/useLicenseStore'
import { Button } from '../components/Button'
import { LogoMark } from '../components/LogoMark'
import { AuroraBackground } from '../components/AuroraBackground'

interface LicenseGatePageProps {
  onActivated: () => void
}

const FEATURES: Array<{ icon: string; label: string }> = [
  { icon: '🖥', label: 'Multi-monitor aware' },
  { icon: '⚡', label: 'One-click launch' },
  { icon: '🔒', label: 'Locked to this PC' }
]

export function LicenseGatePage({ onActivated }: LicenseGatePageProps) {
  const status = useLicenseStore((s) => s.status)
  const activate = useLicenseStore((s) => s.activate)
  const [key, setKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setError(null)
  }, [key])

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    if (!key.trim()) return
    setSubmitting(true)
    setError(null)
    const result = await activate(key)
    setSubmitting(false)
    if (result.success) {
      onActivated()
    } else {
      setError(result.message ?? 'Activation failed.')
    }
  }

  async function copyMachineId(): Promise<void> {
    if (!status?.machineId) return
    try {
      await navigator.clipboard.writeText(status.machineId)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // clipboard access denied — non-critical, the ID is still selectable text
    }
  }

  return (
    <div className="drag-region h-screen w-screen flex items-center justify-center bg-base-950 relative overflow-hidden">
      <AuroraBackground />

      <div className="no-drag relative w-full max-w-md mx-4 animate-scale-in">
        <div className="panel shadow-glow p-8 pt-9">
          <div className="flex flex-col items-center text-center mb-7">
            <LogoMark size={56} rounded={16} glow />
            <h1 className="mt-5 text-xl font-semibold text-zinc-100 tracking-tight">Activate DeskFlow</h1>
            <p className="mt-2 text-sm text-zinc-500 leading-relaxed max-w-[30ch]">
              Enter your license key to unlock DeskFlow on this PC. The key is locked to this
              machine's hardware.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600 text-sm select-none">🔑</span>
              <input
                autoFocus
                value={key}
                onChange={(e) => setKey(e.target.value.toUpperCase())}
                placeholder="DESKFLOW-123456789012"
                spellCheck={false}
                className="w-full h-12 pl-11 pr-4 rounded-xl bg-base-900/80 border border-white/[0.08] text-sm text-zinc-100 tracking-wider font-mono placeholder:text-zinc-600 transition-all focus:outline-none focus:ring-2 focus:ring-accent-400/50 focus:border-accent-400/50"
              />
            </div>
            {error && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 animate-fade-in">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting || !key.trim()}>
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  Activating…
                </span>
              ) : (
                'Activate'
              )}
            </Button>
          </form>

          <div className="mt-7 pt-6 border-t border-white/[0.06] grid grid-cols-3 gap-2 text-center">
            {FEATURES.map((f) => (
              <div key={f.label} className="flex flex-col items-center gap-1.5">
                <span className="text-base">{f.icon}</span>
                <span className="text-[10.5px] leading-tight text-zinc-500">{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={copyMachineId}
          className="no-drag mt-4 w-full flex items-center justify-center gap-2 text-[11px] text-zinc-600 hover:text-zinc-400 transition-colors"
        >
          <span>Machine ID</span>
          <span className="font-mono text-zinc-500 select-text">{status?.machineId ?? '…'}</span>
          <span className="text-zinc-700">{copied ? '· copied' : '· copy'}</span>
        </button>
      </div>
    </div>
  )
}
