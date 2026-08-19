import { useEffect, useState } from 'react'
import type { BrowserChoice, WebsiteLaunchConfig, WindowMode } from '@shared/types/workspace'
import type { MonitorInfo } from '@shared/types/monitor'
import { Modal } from './Modal'
import { Button } from './Button'

interface WebsiteEditorModalProps {
  config: WebsiteLaunchConfig | null
  monitors: MonitorInfo[]
  onClose: () => void
  onSave: (config: WebsiteLaunchConfig) => void
}

const BROWSERS: BrowserChoice[] = ['default', 'chrome', 'edge', 'firefox']
const WINDOW_MODES: WindowMode[] = ['normal', 'maximized', 'minimized']

export function WebsiteEditorModal({ config, monitors, onClose, onSave }: WebsiteEditorModalProps) {
  const [form, setForm] = useState<WebsiteLaunchConfig | null>(null)

  useEffect(() => {
    setForm(config)
  }, [config])

  if (!form) return null

  const monitorOptions =
    form.monitorIndex < monitors.length
      ? monitors
      : [...monitors, { index: form.monitorIndex, label: `Monitor ${form.monitorIndex + 1} (unavailable)` } as MonitorInfo]

  const canSave = form.url.trim().length > 0

  return (
    <Modal
      open={!!config}
      onClose={onClose}
      title="Configure Website"
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => onSave(form)} disabled={!canSave}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Name">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="YouTube"
              className="input"
            />
          </Field>
          <Field label="URL">
            <input
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://youtube.com"
              className="input"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Browser">
            <select
              value={form.browser}
              onChange={(e) => setForm({ ...form, browser: e.target.value as BrowserChoice })}
              className="select"
            >
              {BROWSERS.map((b) => (
                <option key={b} value={b}>
                  {b === 'default' ? 'Default browser' : b[0].toUpperCase() + b.slice(1)}
                </option>
              ))}
            </select>
          </Field>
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
        </div>

        <div className="grid grid-cols-2 gap-4">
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
          <Field label="Launch Delay (seconds)">
            <input
              type="number"
              min={0}
              value={form.delaySeconds}
              onChange={(e) => setForm({ ...form, delaySeconds: Math.max(0, Number(e.target.value)) })}
              className="input"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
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
