import { useEffect, useState } from 'react'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import { useLicenseStore } from '../stores/useLicenseStore'
import { toast } from '../stores/useToastStore'
import { api } from '../lib/ipc'
import { Button } from '../components/Button'
import { Toggle } from '../components/Toggle'
import { Card } from '../components/Card'
import { ConfirmDialog } from '../components/ConfirmDialog'
import type { AppTheme } from '@shared/types/settings'
import type { HotkeyBinding } from '@shared/types/settings'
import { generateId } from '@shared/utilities/id'

type Tab = 'general' | 'appearance' | 'launching' | 'notifications' | 'hotkeys' | 'data' | 'license'

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'launching', label: 'Launching' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'hotkeys', label: 'Hotkeys' },
  { id: 'data', label: 'Data' },
  { id: 'license', label: 'License' }
]

export function SettingsPage() {
  const [tab, setTab] = useState<Tab>('general')
  const { settings, load, update, reset, exportConfig, importConfig } = useSettingsStore()
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    if (!settings) load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!settings) {
    return (
      <div className="p-8 space-y-3">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-64" />
      </div>
    )
  }

  return (
    <div className="p-8 animate-fade-in max-w-4xl">
      <h1 className="text-xl font-semibold text-zinc-100 mb-6">Settings</h1>

      <div className="flex gap-6">
        <nav className="w-40 shrink-0 space-y-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                tab === t.id ? 'bg-accent-500/15 text-accent-400' : 'text-zinc-400 hover:bg-white/[0.05]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex-1 min-w-0">
          {tab === 'general' && (
            <Card className="p-5 divide-y divide-white/[0.05]">
              <Toggle
                checked={settings.general.startWithWindows}
                onChange={(v) => update({ general: { startWithWindows: v } })}
                label="Start DeskFlow with Windows"
                description="Launch DeskFlow automatically when you sign in."
              />
              <Toggle
                checked={settings.general.minimizeToTray}
                onChange={(v) => update({ general: { minimizeToTray: v } })}
                label="Minimize to tray"
                description="Keep DeskFlow running in the system tray when minimized."
              />
              <Toggle
                checked={settings.general.closeToTray}
                onChange={(v) => update({ general: { closeToTray: v } })}
                label="Close to tray"
                description="Closing the window keeps DeskFlow running in the background."
              />
              <Toggle
                checked={settings.general.launchLastWorkspaceOnStartup}
                onChange={(v) => update({ general: { launchLastWorkspaceOnStartup: v } })}
                label="Launch last workspace on startup"
                description="Automatically launch the most recently used workspace when DeskFlow starts."
              />
            </Card>
          )}

          {tab === 'appearance' && (
            <Card className="p-5">
              <p className="text-sm text-zinc-400 mb-3">Theme</p>
              <div className="grid grid-cols-3 gap-3">
                {(['dark', 'light', 'system'] as AppTheme[]).map((theme) => (
                  <button
                    key={theme}
                    onClick={() => update({ appearance: { theme } })}
                    className={`rounded-xl border px-4 py-3 text-sm capitalize transition-colors ${
                      settings.appearance.theme === theme
                        ? 'border-accent-400 bg-accent-500/10 text-accent-300'
                        : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
                    }`}
                  >
                    {theme}
                  </button>
                ))}
              </div>
              <p className="text-xs text-zinc-600 mt-3">
                DeskFlow is currently optimized for dark mode; light and system themes are coming soon.
              </p>
            </Card>
          )}

          {tab === 'launching' && (
            <Card className="p-5 space-y-4">
              <NumberSetting
                label="Default launch delay"
                description="Default stagger applied to newly added applications, in seconds."
                value={settings.launching.defaultLaunchDelaySeconds}
                onChange={(v) => update({ launching: { defaultLaunchDelaySeconds: v } })}
              />
              <NumberSetting
                label="Window detection timeout"
                description="How long DeskFlow waits for a launched app's window to appear, in seconds."
                value={settings.launching.windowDetectionTimeoutSeconds}
                onChange={(v) => update({ launching: { windowDetectionTimeoutSeconds: v } })}
              />
              <Toggle
                checked={settings.launching.retryFailedApplications}
                onChange={(v) => update({ launching: { retryFailedApplications: v } })}
                label="Retry failed applications"
                description="If a window isn't detected in time, DeskFlow tries once more before marking it failed."
              />
            </Card>
          )}

          {tab === 'notifications' && (
            <Card className="p-5 divide-y divide-white/[0.05]">
              <Toggle
                checked={settings.notifications.workspaceLaunched}
                onChange={(v) => update({ notifications: { workspaceLaunched: v } })}
                label="Workspace launched"
                description='Notify when a workspace finishes launching successfully.'
              />
              <Toggle
                checked={settings.notifications.applicationFailed}
                onChange={(v) => update({ notifications: { applicationFailed: v } })}
                label="Application failed"
                description="Notify when one or more applications fail to launch."
              />
              <Toggle
                checked={settings.notifications.monitorUnavailable}
                onChange={(v) => update({ notifications: { monitorUnavailable: v } })}
                label="Monitor unavailable"
                description="Notify when a workspace expects a monitor that isn't connected."
              />
            </Card>
          )}

          {tab === 'hotkeys' && <HotkeysTab hotkeys={settings.hotkeys} />}

          {tab === 'data' && (
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-zinc-200">Export configuration</div>
                  <div className="text-xs text-zinc-500 mt-0.5">Save your workspaces and settings to a JSON file.</div>
                </div>
                <Button variant="secondary" onClick={exportConfig}>
                  Export
                </Button>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-white/[0.05]">
                <div>
                  <div className="text-sm text-zinc-200">Import configuration</div>
                  <div className="text-xs text-zinc-500 mt-0.5">Restore workspaces and settings from a JSON file.</div>
                </div>
                <Button variant="secondary" onClick={importConfig}>
                  Import
                </Button>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-white/[0.05]">
                <div>
                  <div className="text-sm text-red-400">Reset settings</div>
                  <div className="text-xs text-zinc-500 mt-0.5">Restore all settings to their defaults. Workspaces are kept.</div>
                </div>
                <Button variant="danger" onClick={() => setConfirmReset(true)}>
                  Reset
                </Button>
              </div>
            </Card>
          )}

          {tab === 'license' && <LicenseTab />}
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset settings?"
        description="All preferences will return to their defaults. Your workspaces will not be affected."
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false)
          reset()
        }}
      />
    </div>
  )
}

function NumberSetting({
  label,
  description,
  value,
  onChange
}: {
  label: string
  description: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="pr-4">
        <div className="text-sm text-zinc-200">{label}</div>
        <div className="text-xs text-zinc-500 mt-0.5">{description}</div>
      </div>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
        className="input w-20 text-center shrink-0"
      />
    </div>
  )
}

function HotkeysTab({ hotkeys }: { hotkeys: HotkeyBinding[] }) {
  const workspaces = useWorkspaceStore((s) => s.workspaces)
  const loadWorkspaces = useWorkspaceStore((s) => s.load)
  const loadSettings = useSettingsStore((s) => s.load)
  const [rows, setRows] = useState<HotkeyBinding[]>(hotkeys)

  useEffect(() => {
    if (workspaces.length === 0) loadWorkspaces()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setRows(hotkeys)
  }, [hotkeys])

  async function saveRow(row: HotkeyBinding): Promise<void> {
    try {
      await api.hotkeys.set(row)
      await loadSettings()
      toast('success', 'Shortcut saved.')
    } catch (err) {
      toast('error', (err as Error).message)
    }
  }

  async function removeRow(id: string): Promise<void> {
    if (id.startsWith('draft_')) {
      setRows((r) => r.filter((row) => row.id !== id))
      return
    }
    await api.hotkeys.remove(id)
    await loadSettings()
  }

  function addRow(): void {
    if (workspaces.length === 0) {
      toast('info', 'Create a workspace first.')
      return
    }
    setRows((r) => [
      ...r,
      { id: `draft_${generateId()}`, accelerator: '', workspaceId: workspaces[0].id, enabled: true }
    ])
  }

  return (
    <Card className="p-5 space-y-3">
      <p className="text-xs text-zinc-500">
        Use at least two modifiers (e.g. Ctrl+Alt+G) so shortcuts don't conflict with Windows or other apps.
      </p>
      {rows.length === 0 && <p className="text-sm text-zinc-500 py-4 text-center">No shortcuts configured yet.</p>}
      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-2">
          <input
            value={row.accelerator}
            onChange={(e) => setRows((r) => r.map((x) => (x.id === row.id ? { ...x, accelerator: e.target.value } : x)))}
            placeholder="Ctrl+Alt+G"
            className="input w-40 font-mono"
          />
          <select
            value={row.workspaceId}
            onChange={(e) => setRows((r) => r.map((x) => (x.id === row.id ? { ...x, workspaceId: e.target.value } : x)))}
            className="select flex-1"
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                Launch {w.name}
              </option>
            ))}
          </select>
          <Button variant="secondary" size="sm" onClick={() => saveRow(row)}>
            Save
          </Button>
          <Button variant="ghost" size="sm" onClick={() => removeRow(row.id)} className="text-red-400">
            Remove
          </Button>
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={addRow}>
        + Add Shortcut
      </Button>
    </Card>
  )
}

function LicenseTab() {
  const { status, load, deactivate } = useLicenseStore()
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)

  useEffect(() => {
    if (!status) load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Card className="p-5 space-y-5">
      <div>
        <div className="text-sm text-zinc-200">Status</div>
        <div className="text-xs text-emerald-400 mt-0.5">Activated</div>
      </div>
      <div>
        <div className="text-sm text-zinc-200">License key</div>
        <div className="text-xs text-zinc-500 mt-0.5 font-mono">{status?.key ?? '—'}</div>
      </div>
      <div>
        <div className="text-sm text-zinc-200">Machine ID</div>
        <div className="text-xs text-zinc-500 mt-0.5 font-mono">{status?.machineId ?? '—'}</div>
      </div>

      <div className="pt-4 border-t border-white/[0.05]">
        <div className="text-sm text-red-400 mb-1">Danger zone</div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-zinc-500 max-w-sm">
            Deactivating removes this license from the current machine. You'll need to enter a key again to keep
            using DeskFlow.
          </p>
          <Button variant="danger" onClick={() => setConfirmDeactivate(true)}>
            Deactivate
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeactivate}
        title="Deactivate license?"
        description="DeskFlow will lock until you enter a valid license key again."
        confirmLabel="Deactivate"
        onCancel={() => setConfirmDeactivate(false)}
        onConfirm={() => {
          setConfirmDeactivate(false)
          deactivate()
        }}
      />
    </Card>
  )
}
