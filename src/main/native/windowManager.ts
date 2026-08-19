import { runPowerShellJson } from './powershellRunner'
import {
  WIN32_TOOLKIT_CSHARP,
  SW_MAXIMIZE,
  SW_MINIMIZE,
  SW_RESTORE,
  SWP_NOACTIVATE,
  SWP_NOZORDER,
  SWP_SHOWWINDOW
} from './win32Toolkit'
import type { WindowMode } from '@shared/types/workspace'
import { logger } from '../logging/logger'

export interface NativeWindowInfo {
  hwnd: string
  pid: number
  title: string
  exePath: string | null
  exeName: string | null
  x: number
  y: number
  width: number
  height: number
  isMinimized: boolean
  isMaximized: boolean
}

interface ListWindowsPayload {
  items: NativeWindowInfo[]
}

function buildToolkitPrelude(): string {
  return `
$ErrorActionPreference = 'SilentlyContinue'
$src = @'
${WIN32_TOOLKIT_CSHARP}
'@
Add-Type -TypeDefinition $src -Language CSharp
`
}

function buildListWindowsScript(): string {
  return `
${buildToolkitPrelude()}
$results = New-Object System.Collections.Generic.List[object]
foreach ($hWnd in [DeskFlowWin32]::TopLevelWindows()) {
  if (-not [DeskFlowWin32]::IsWindowVisible($hWnd)) { continue }
  $root = [DeskFlowWin32]::GetAncestor($hWnd, 2)
  if ($root -ne $hWnd) { continue }
  $title = [DeskFlowWin32]::GetTitle($hWnd)
  if ([string]::IsNullOrEmpty($title)) { continue }
  $exStyle = [DeskFlowWin32]::GetWindowLong($hWnd, -20)
  if (($exStyle -band 0x80) -ne 0) { continue }
  $procId = 0
  [void][DeskFlowWin32]::GetWindowThreadProcessId($hWnd, [ref]$procId)
  $rect = New-Object DeskFlowWin32+RECT
  [void][DeskFlowWin32]::GetWindowRect($hWnd, [ref]$rect)
  $isMin = [DeskFlowWin32]::IsIconic($hWnd)
  $isMax = [DeskFlowWin32]::IsZoomed($hWnd)
  $exePath = $null
  $exeName = $null
  try {
    $p = Get-Process -Id $procId -ErrorAction Stop
    $exeName = $p.ProcessName
    try { $exePath = $p.Path } catch {}
  } catch {}
  $results.Add([PSCustomObject]@{
    hwnd = $hWnd.ToInt64().ToString()
    pid = $procId
    title = $title
    exePath = $exePath
    exeName = $exeName
    x = $rect.Left
    y = $rect.Top
    width = ($rect.Right - $rect.Left)
    height = ($rect.Bottom - $rect.Top)
    isMinimized = [bool]$isMin
    isMaximized = [bool]$isMax
  })
}
[PSCustomObject]@{ items = $results } | ConvertTo-Json -Depth 5 -Compress
`
}

export async function listTopLevelWindows(): Promise<NativeWindowInfo[]> {
  const result = await runPowerShellJson<ListWindowsPayload>(buildListWindowsScript())
  if (!result.ok || !result.data) return []
  return normalizeItems(result.data.items)
}

function normalizeItems(items: NativeWindowInfo[] | NativeWindowInfo | null | undefined): NativeWindowInfo[] {
  if (!items) return []
  return Array.isArray(items) ? items : [items]
}

export interface PositionWindowTarget {
  x: number
  y: number
  width: number
  height: number
  windowMode: WindowMode
}

function buildPositionScript(hwndDecimal: string, target: PositionWindowTarget): string {
  const cmdShow =
    target.windowMode === 'maximized' ? SW_MAXIMIZE : target.windowMode === 'minimized' ? SW_MINIMIZE : SW_RESTORE
  const flags = SWP_NOZORDER | SWP_NOACTIVATE | SWP_SHOWWINDOW
  return `
${buildToolkitPrelude()}
$hwnd = [IntPtr]${hwndDecimal}
$ok = $true
if (${target.windowMode === 'minimized' ? '$true' : '$false'}) {
  $ok = [DeskFlowWin32]::ShowWindow($hwnd, ${SW_MINIMIZE})
} else {
  [void][DeskFlowWin32]::ShowWindow($hwnd, ${SW_RESTORE})
  $ok = [DeskFlowWin32]::SetWindowPos($hwnd, [IntPtr]::Zero, ${Math.round(target.x)}, ${Math.round(target.y)}, ${Math.round(target.width)}, ${Math.round(target.height)}, ${flags})
  if (${target.windowMode === 'maximized' ? '$true' : '$false'}) {
    [void][DeskFlowWin32]::ShowWindow($hwnd, ${cmdShow})
  }
}
[PSCustomObject]@{ ok = [bool]$ok } | ConvertTo-Json -Compress
`
}

export async function positionWindow(hwndDecimal: string, target: PositionWindowTarget): Promise<boolean> {
  const result = await runPowerShellJson<{ ok: boolean }>(buildPositionScript(hwndDecimal, target))
  if (!result.ok || !result.data) {
    logger.warn(`positionWindow failed for hwnd ${hwndDecimal}: ${result.error ?? 'unknown error'}`)
    return false
  }
  return result.data.ok
}

export interface WaitForWindowCriteria {
  pid?: number
  exeName?: string
}

export async function waitForWindow(
  criteria: WaitForWindowCriteria,
  timeoutMs: number,
  pollIntervalMs = 500
): Promise<NativeWindowInfo | null> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const windows = await listTopLevelWindows()
    const match = windows.find((w) => {
      if (criteria.pid !== undefined && w.pid === criteria.pid) return true
      if (criteria.exeName && w.exeName && w.exeName.toLowerCase() === criteria.exeName.toLowerCase()) return true
      return false
    })
    if (match) return match
    await sleep(pollIntervalMs)
  }
  return null
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
