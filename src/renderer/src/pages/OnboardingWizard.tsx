import { useEffect, useState } from 'react'
import { Button } from '../components/Button'
import { MonitorLayout } from '../components/MonitorLayout'
import { api } from '../lib/ipc'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import type { MonitorInfo } from '@shared/types/monitor'

interface OnboardingWizardProps {
  onFinish: () => void
}

const STEP_COUNT = 5

export function OnboardingWizard({ onFinish }: OnboardingWizardProps) {
  const [step, setStep] = useState(0)
  const [monitors, setMonitors] = useState<MonitorInfo[]>([])
  const [appCount, setAppCount] = useState<number | null>(null)
  const [scanning, setScanning] = useState(false)
  const [workspaceName, setWorkspaceName] = useState('')
  const [creating, setCreating] = useState(false)
  const updateSettings = useSettingsStore((s) => s.update)
  const createWorkspace = useWorkspaceStore((s) => s.create)

  useEffect(() => {
    if (step === 1) {
      api.monitors.list().then(setMonitors).catch(() => {})
    }
    if (step === 2 && appCount === null) {
      setScanning(true)
      api
        .apps.listInstalled()
        .then((apps) => setAppCount(apps.length))
        .catch(() => setAppCount(0))
        .finally(() => setScanning(false))
    }
  }, [step]) // eslint-disable-line react-hooks/exhaustive-deps

  async function finish(): Promise<void> {
    await updateSettings({ onboardingCompleted: true })
    onFinish()
  }

  async function skip(): Promise<void> {
    await updateSettings({ onboardingCompleted: true })
    onFinish()
  }

  async function handleCreateWorkspace(): Promise<void> {
    if (!workspaceName.trim()) return
    setCreating(true)
    await createWorkspace(workspaceName.trim())
    setCreating(false)
    setStep(4)
  }

  return (
    <div className="drag-region h-screen w-screen flex items-center justify-center bg-base-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(99,102,241,0.12),transparent_55%)]" />
      <div className="no-drag relative panel w-full max-w-lg p-8 animate-scale-in">
        <div className="flex items-center justify-center gap-1.5 mb-6">
          {Array.from({ length: STEP_COUNT }).map((_, i) => (
            <div
              key={i}
              className={`h-1 rounded-full transition-all duration-200 ${
                i === step ? 'w-6 bg-accent-500' : i < step ? 'w-3 bg-accent-500/50' : 'w-3 bg-base-700'
              }`}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="text-center animate-fade-in">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-accent-400 to-accent-600 shadow-glow mb-5" />
            <h1 className="text-xl font-semibold text-zinc-100">Welcome to DeskFlow</h1>
            <p className="mt-2 text-sm text-zinc-500 leading-relaxed">
              Save your desktop setups and launch your entire workspace — apps, sites, and window
              layout — with one click.
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="animate-fade-in">
            <h2 className="text-base font-semibold text-zinc-100 text-center">Detecting your monitors</h2>
            <p className="mt-1.5 mb-5 text-sm text-zinc-500 text-center">
              DeskFlow found {monitors.length} monitor{monitors.length === 1 ? '' : 's'} connected.
            </p>
            <MonitorLayout monitors={monitors} />
          </div>
        )}

        {step === 2 && (
          <div className="text-center animate-fade-in">
            <h2 className="text-base font-semibold text-zinc-100">Detecting installed applications</h2>
            <p className="mt-1.5 text-sm text-zinc-500">
              {scanning ? 'Scanning your Start Menu…' : `Found ${appCount ?? 0} applications ready to use.`}
            </p>
            <div className="mt-6 h-24 flex items-center justify-center">
              {scanning ? (
                <span className="w-8 h-8 rounded-full border-2 border-base-700 border-t-accent-400 animate-spin" />
              ) : (
                <span className="text-4xl">✓</span>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="animate-fade-in">
            <h2 className="text-base font-semibold text-zinc-100 text-center">Create your first workspace</h2>
            <p className="mt-1.5 mb-5 text-sm text-zinc-500 text-center">
              Give it a name — you can add applications and websites once you're inside DeskFlow.
            </p>
            <input
              autoFocus
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="Gaming, Coding, Work…"
              className="w-full h-11 px-4 rounded-lg bg-base-900 border border-white/[0.08] text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-accent-400/50"
            />
          </div>
        )}

        {step === 4 && (
          <div className="text-center animate-fade-in">
            <div className="text-4xl mb-4">🎉</div>
            <h1 className="text-xl font-semibold text-zinc-100">You're all set</h1>
            <p className="mt-2 text-sm text-zinc-500">
              Head into DeskFlow to finish building out your workspace and launch it whenever you need.
            </p>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between">
          <button onClick={skip} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
            Skip setup
          </button>
          <div className="flex gap-2">
            {step > 0 && step < 4 && (
              <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            )}
            {step === 3 ? (
              <Button variant="primary" onClick={workspaceName.trim() ? handleCreateWorkspace : () => setStep(4)} disabled={creating}>
                {workspaceName.trim() ? (creating ? 'Creating…' : 'Create & continue') : 'Continue'}
              </Button>
            ) : step === 4 ? (
              <Button variant="primary" onClick={finish}>
                Open DeskFlow
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setStep((s) => s + 1)}>
                Continue
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
