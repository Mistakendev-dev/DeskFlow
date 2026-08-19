import { runPowerShellJson } from './powershellRunner'

export interface StartMenuShortcut {
  name: string
  targetPath: string
}

interface ScanPayload {
  items: StartMenuShortcut[]
}

const SCAN_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
$shell = New-Object -ComObject WScript.Shell
$paths = @(
  [Environment]::GetFolderPath('CommonPrograms'),
  [Environment]::GetFolderPath('Programs')
)
$results = New-Object System.Collections.Generic.List[object]
$seen = New-Object System.Collections.Generic.HashSet[string]
foreach ($base in $paths) {
  if (-not (Test-Path $base)) { continue }
  Get-ChildItem -Path $base -Recurse -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object {
    try {
      $lnk = $shell.CreateShortcut($_.FullName)
      $target = $lnk.TargetPath
      if ($target -and $target.ToLower().EndsWith('.exe') -and (Test-Path $target)) {
        $key = $target.ToLower()
        if ($seen.Add($key)) {
          $results.Add([PSCustomObject]@{
            name = [System.IO.Path]::GetFileNameWithoutExtension($_.Name)
            targetPath = $target
          })
        }
      }
    } catch {}
  }
}
[PSCustomObject]@{ items = $results } | ConvertTo-Json -Depth 3 -Compress
`

export async function scanStartMenuShortcuts(): Promise<StartMenuShortcut[]> {
  const result = await runPowerShellJson<ScanPayload>(SCAN_SCRIPT, 25_000)
  if (!result.ok || !result.data) return []
  const items = result.data.items
  if (!items) return []
  return Array.isArray(items) ? items : [items]
}
