import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, dirname, extname } from 'node:path'
import { shell } from 'electron'
import { generateId } from '@shared/utilities/id'
import { splitArgs } from '@shared/utilities/splitArgs'
import type { AppLaunchConfig, WebsiteLaunchConfig, Workspace } from '@shared/types/workspace'
import type { AppSettings } from '@shared/types/settings'
import type { MonitorInfo } from '@shared/types/monitor'
import type { LaunchItemProgress, LaunchProgressEvent, LaunchResultSummary } from '@shared/types/launch'
import { listMonitors } from '../native/monitorService'
import { positionWindow, waitForWindow } from '../native/windowManager'
import { resolveTarget } from './resolveTarget'
import { browserExeName, findBrowserExecutable } from './browserPaths'

type SetStatus = (status: LaunchItemProgress['status'], message?: string) => void
type ProgressCallback = (event: LaunchProgressEvent) => void
type ItemOutcome = { ok: boolean; monitorWarning?: string }

function exeNameOf(path: string): string {
  return basename(path, extname(path))
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function launchApp(
  cfg: AppLaunchConfig,
  settings: AppSettings,
  monitors: MonitorInfo[],
  setStatus: SetStatus
): Promise<ItemOutcome> {
  if (cfg.delaySeconds > 0) {
    setStatus('waiting_delay')
    await sleep(cfg.delaySeconds * 1000)
  }

  if (!existsSync(cfg.executablePath)) {
    setStatus('failed', `Executable not found: ${cfg.executablePath}`)
    return { ok: false }
  }

  setStatus('launching')
  let pid: number | undefined
  try {
    const args = splitArgs(cfg.launchArgs ?? '')
    const child = spawn(cfg.executablePath, args, {
      detached: true,
      stdio: 'ignore',
      cwd: dirname(cfg.executablePath)
    })
    child.unref()
    pid = child.pid
  } catch {
    setStatus('failed', `${cfg.name} could not be launched.`)
    return { ok: false }
  }

  setStatus('waiting_window')
  const timeoutMs = settings.launching.windowDetectionTimeoutSeconds * 1000
  let win = await waitForWindow({ pid, exeName: exeNameOf(cfg.executablePath) }, timeoutMs)

  if (!win && settings.launching.retryFailedApplications) {
    win = await waitForWindow({ exeName: exeNameOf(cfg.executablePath) }, Math.min(timeoutMs, 5000))
  }

  if (!win) {
    setStatus('failed', `${cfg.name} started, but no window appeared in time.`)
    return { ok: false }
  }

  setStatus('positioning')
  const { target, monitorFallback } = resolveTarget(monitors, cfg.monitorIndex, cfg.position, cfg.size, cfg.windowMode)
  const positioned = await positionWindow(win.hwnd, target)
  const monitorWarning = monitorFallback ? `Monitor ${cfg.monitorIndex + 1} is unavailable.` : undefined

  if (!positioned) {
    setStatus('failed', `${cfg.name} opened, but its window could not be moved.`)
    return { ok: false, monitorWarning }
  }

  setStatus('success', monitorFallback ? `Monitor ${cfg.monitorIndex + 1} unavailable — used primary monitor.` : undefined)
  return { ok: true, monitorWarning }
}

async function launchWebsite(
  cfg: WebsiteLaunchConfig,
  settings: AppSettings,
  monitors: MonitorInfo[],
  setStatus: SetStatus
): Promise<ItemOutcome> {
  if (cfg.delaySeconds > 0) {
    setStatus('waiting_delay')
    await sleep(cfg.delaySeconds * 1000)
  }
  setStatus('launching')

  let url = cfg.url.trim()
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`

  if (cfg.browser === 'default') {
    try {
      await shell.openExternal(url)
      setStatus('success')
      return { ok: true }
    } catch {
      setStatus('failed', `Could not open ${url}.`)
      return { ok: false }
    }
  }

  const browserExe = findBrowserExecutable(cfg.browser)
  if (!browserExe) {
    try {
      await shell.openExternal(url)
      setStatus('success', `${cfg.browser} was not found — opened in your default browser instead.`)
      return { ok: true }
    } catch {
      setStatus('failed', `Could not open ${url}.`)
      return { ok: false }
    }
  }

  try {
    const child = spawn(browserExe, [url], { detached: true, stdio: 'ignore' })
    child.unref()
  } catch {
    setStatus('failed', `${cfg.browser} could not be launched.`)
    return { ok: false }
  }

  setStatus('waiting_window')
  const timeoutMs = settings.launching.windowDetectionTimeoutSeconds * 1000
  const win = await waitForWindow({ exeName: browserExeName(cfg.browser) }, timeoutMs)
  if (!win) {
    setStatus('success', 'Opened, but the browser window could not be located for positioning.')
    return { ok: true }
  }

  setStatus('positioning')
  const { target, monitorFallback } = resolveTarget(monitors, cfg.monitorIndex, cfg.position, cfg.size, cfg.windowMode)
  const positioned = await positionWindow(win.hwnd, target)
  const monitorWarning = monitorFallback ? `Monitor ${cfg.monitorIndex + 1} is unavailable.` : undefined
  setStatus(
    'success',
    !positioned
      ? 'Opened, but the browser window could not be moved (it may share a window with other tabs).'
      : monitorFallback
        ? `Monitor ${cfg.monitorIndex + 1} unavailable — used primary monitor.`
        : undefined
  )
  return { ok: true, monitorWarning }
}

export async function runWorkspaceLaunch(
  workspace: Workspace,
  settings: AppSettings,
  onProgress: ProgressCallback
): Promise<LaunchResultSummary> {
  const runId = generateId('run')
  const startedAt = Date.now()

  const combined: Array<
    | { order: number; kind: 'app'; app: AppLaunchConfig }
    | { order: number; kind: 'website'; site: WebsiteLaunchConfig }
  > = [
    ...workspace.applications.map((app) => ({ order: app.order, kind: 'app' as const, app })),
    ...workspace.websites.map((site) => ({ order: site.order, kind: 'website' as const, site }))
  ].sort((a, b) => a.order - b.order)

  const items: LaunchItemProgress[] = combined.map((entry) => ({
    itemId: entry.kind === 'app' ? entry.app.id : entry.site.id,
    kind: entry.kind,
    name: entry.kind === 'app' ? entry.app.name : entry.site.name,
    status: 'pending'
  }))

  function emit(done: boolean): void {
    onProgress({ workspaceId: workspace.id, runId, items: items.map((i) => ({ ...i })), done, startedAt })
  }

  function setStatus(id: string, status: LaunchItemProgress['status'], message?: string): void {
    const item = items.find((i) => i.itemId === id)
    if (!item) return
    item.status = status
    if (message !== undefined) item.message = message
    emit(false)
  }

  emit(false)

  const monitors = listMonitors()
  let succeeded = 0
  let failed = 0
  const monitorWarnings = new Set<string>()

  for (const entry of combined) {
    const id = entry.kind === 'app' ? entry.app.id : entry.site.id
    const result =
      entry.kind === 'app'
        ? await launchApp(entry.app, settings, monitors, (status, message) => setStatus(id, status, message))
        : await launchWebsite(entry.site, settings, monitors, (status, message) => setStatus(id, status, message))
    if (result.ok) succeeded++
    else failed++
    if (result.monitorWarning) monitorWarnings.add(result.monitorWarning)
  }

  emit(true)

  return {
    workspaceId: workspace.id,
    runId,
    succeeded,
    failed,
    skipped: 0,
    total: items.length,
    monitorWarnings: Array.from(monitorWarnings)
  }
}
