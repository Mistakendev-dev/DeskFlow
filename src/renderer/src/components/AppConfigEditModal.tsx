import { useEffect, useState } from 'react'
import type { AppLaunchConfig, WindowMode } from '@shared/types/workspace'
import type { MonitorInfo } from '@shared/types/monitor'
import { Modal } from './Modal'
import { Button } from './Button'
import { api } from '../lib/ipc'
import { toast } from '../stores/useToastStore'

interface AppConfigEditModalProps {
  config: AppLaunchConfig | null
  monitors: MonitorInfo[]
  onClose: () => void
  onSave: (config: AppLaunchConfig) => void
}

const WINDOW_MODES: WindowMode[] = ['normal', 'maximized', 'minimized']

export function AppConfigEditModal({ config, monitors, onClose, onSave }: AppConfigEditModalProps) {
  const [form, setForm] = useState<AppLaunchConfig | null>(null)
  const [capturing, setCapturing] = useState(false)

  useEffect(() => {
    setForm(config)
  }, [config])

  if (!form) return null

  async function captureCurrentPosition(): Promise<void> {
    if (!form) return
    setCapturing(true)
    try {
      const result = await api.apps.capturePosition({ executablePath: form.executablePath })
      if (!result.found) {
        toast('info', `${form.name} isn't currently running. Open it, position it, then try again.`)
        return
      }
      setForm({
        ...form,
        monitorIndex: result.monitorIndex,
        windowMode: result.windowMode,
        position: result.position,
        size: result.size
      })
      toast('success', 'Captured current window position.')
    } finally {
      setCapturing(false)
    }
  }

  const monitorOptions =
    form.monitorIndex < monitors.length
      ? monitors
      : [...monitors, { index: form.monitorIndex, label: `Monitor ${form.monitorIndex + 1} (unavailable)` } as MonitorInfo]

  return (
    <Modal open={!!config} onClose={onClose} title={`Configure ${form.name}`} width="lg" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={() => onSave(form)}>Save</Button>
      </>
    }>
      <div className="space-y-5">
        <div className="flex justify-between items-center">
          <p className="text-xs text-zinc-500 truncate max-w-[70%]">{form.executablePath}</p>
          <Button variant="secondary" size="sm" onClick={captureCurrentPosition} disabled={capturing}>
            {capturing ? 'Capturing…' : 'Capture Current Position'}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Monitor">
            <select
              value={form.monitorIndex}
              onChange={(e) => setForm({ ...form, monitorIndex: Number(e.target.value) })}
              className="select"
            >
              {monitorOptions.map((m) => (
                <option key={m.index} value={m.index}>
                  {m.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Window Mode">
            <select
              value={form.windowMode}
              onChange={(e) => setForm({ ...form, windowMode: e.target.value as WindowMode })}
              className="select"
            >
              {WINDOW_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode[0].toUpperCase() + mode.slice(1)}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Position X">
            <input
              type="number"
              value={form.position.x}
              onChange={(e) => setForm({ ...form, position: { ...form.position, x: Number(e.target.value) } })}
              className="input"
            />
          </Field>
          <Field label="Position Y">
            <input
              type="number"
              value={form.position.y}
              onChange={(e) => setForm({ ...form, position: { ...form.position, y: Number(e.target.value) } })}
              className="input"
            />
          </Field>

          <Field label="Width">
            <input
              type="number"
              value={form.size.width}
              onChange={(e) => setForm({ ...form, size: { ...form.size, width: Number(e.target.value) } })}
              className="input"
            />
          </Field>
          <Field label="Height">
            <input
              type="number"
              value={form.size.height}
              onChange={(e) => setForm({ ...form, size: { ...form.size, height: Number(e.target.value) } })}
              className="input"
            />
          </Field>

          <Field label="Launch Delay (seconds)">
            <input
              type="number"
              min={0}
              value={form.delaySeconds}
              onChange={(e) => setForm({ ...form, delaySeconds: Math.max(0, Number(e.target.value)) })}
              className="input"
            />
          </Field>

          <Field label="Launch Arguments">
            <input
              value={form.launchArgs}
              onChange={(e) => setForm({ ...form, launchArgs: e.target.value })}
              placeholder="Optional"
              className="input"
            />
          </Field>
        </div>
      </div>
    </Modal>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-zinc-400">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}
