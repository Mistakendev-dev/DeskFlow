import { useEffect, useState } from 'react'
import { useLicenseStore } from '../stores/useLicenseStore'
import { Button } from '../components/Button'

interface LicenseGatePageProps {
  onActivated: () => void
}

export function LicenseGatePage({ onActivated }: LicenseGatePageProps) {
  const status = useLicenseStore((s) => s.status)
  const activate = useLicenseStore((s) => s.activate)
  const [key, setKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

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

  return (
    <div className="drag-region h-screen w-screen flex items-center justify-center bg-base-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(99,102,241,0.14),transparent_55%)]" />
      <div className="no-drag relative panel w-full max-w-md p-8 animate-scale-in">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-accent-400 to-accent-600 shadow-glow mb-4" />
          <h1 className="text-lg font-semibold text-zinc-100">Activate DeskFlow</h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            Enter your license key to unlock DeskFlow on this PC. This key will be locked to this
            machine's hardware.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            autoFocus
            value={key}
            onChange={(e) => setKey(e.target.value.toUpperCase())}
            placeholder="DESKFLOW-123456789012"
            className="w-full h-11 px-4 rounded-lg bg-base-900 border border-white/[0.08] text-sm text-zinc-100 tracking-wide font-mono placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-accent-400/50 focus:border-accent-400/50"
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting || !key.trim()}>
            {submitting ? 'Activating…' : 'Activate'}
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/[0.06] text-center">
          <p className="text-[11px] text-zinc-600">Machine ID</p>
          <p className="text-[11px] font-mono text-zinc-500 mt-0.5 select-text">{status?.machineId ?? '…'}</p>
        </div>
      </div>
    </div>
  )
}
