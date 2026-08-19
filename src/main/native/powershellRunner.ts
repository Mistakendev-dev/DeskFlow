import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { logger } from '../logging/logger'

/**
 * DeskFlow controls arbitrary third-party windows (move/resize/enumerate) and reads
 * CPU/motherboard identifiers for licensing. Electron/Node expose neither without a
 * native (compiled) addon. To avoid requiring a native build toolchain on the user's
 * machine, DeskFlow shells out to Windows PowerShell and drives User32/WMI through
 * inline C# (Add-Type) and CIM cmdlets. This is the single choke point for that —
 * no other module spawns processes or touches Win32 directly.
 */

export interface PowerShellResult<T> {
  ok: boolean
  data: T | null
  raw: string
  error?: string
}

const DEFAULT_TIMEOUT_MS = 15_000

/**
 * Multi-line scripts piped through `powershell -Command -` fail silently on this
 * Windows PowerShell (5.1) — any statement spanning more than one line (a multi-line
 * array literal, a foreach block) produces no output and no error. Writing the script
 * to a temp .ps1 file and invoking it with -File is the reliable path, so that's what
 * every caller goes through.
 */
export async function runPowerShellJson<T>(
  script: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<PowerShellResult<T>> {
  const dir = await mkdtemp(join(tmpdir(), 'deskflow-ps-'))
  const scriptPath = join(dir, `${randomUUID()}.ps1`)

  try {
    await writeFile(scriptPath, script, 'utf8')
    return await runScriptFile<T>(scriptPath, timeoutMs)
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

function runScriptFile<T>(scriptPath: string, timeoutMs: number): Promise<PowerShellResult<T>> {
  return new Promise((resolve) => {
    let settled = false
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }
    )

    let stdout = ''
    let stderr = ''

    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      child.kill()
      resolve({ ok: false, data: null, raw: stdout, error: 'PowerShell command timed out' })
    }, timeoutMs)

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8')
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8')
    })

    child.on('error', (err) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ ok: false, data: null, raw: '', error: err.message })
    })

    child.on('close', () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      const trimmed = stdout.trim()
      if (!trimmed) {
        if (stderr.trim()) {
          logger.warn(`PowerShell stderr: ${stderr.trim().slice(0, 500)}`)
        }
        resolve({ ok: true, data: null, raw: '' })
        return
      }
      try {
        const data = JSON.parse(trimmed) as T
        resolve({ ok: true, data, raw: trimmed })
      } catch (err) {
        resolve({
          ok: false,
          data: null,
          raw: trimmed,
          error: `Failed to parse PowerShell JSON output: ${(err as Error).message}`
        })
      }
    })
  })
}

/** Escapes a string for safe interpolation inside a PowerShell single-quoted literal. */
export function psSingleQuote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}
