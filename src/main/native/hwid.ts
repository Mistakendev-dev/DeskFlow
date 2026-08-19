import { createHash } from 'node:crypto'
import * as os from 'node:os'
import { runPowerShellJson } from './powershellRunner'

/**
 * DeskFlow license keys are locked to the machine that activates them (CPU + motherboard
 * serials), so the same key can't be casually copied to another PC. Node has no built-in
 * way to read those identifiers, so this goes through WMI/CIM via PowerShell, same as the
 * rest of the native layer. If WMI is unavailable (locked-down environment, some VMs), we
 * fall back to a hash of OS-level identifiers so the app still has a stable-ish machine id
 * instead of failing outright — this fallback is weaker (it does not survive a full OS
 * reinstall) and is documented in the README.
 */

interface HwidPayload {
  cpuId: string | null
  boardSerial: string | null
  biosSerial: string | null
}

const HWID_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
$cpu = (Get-CimInstance -ClassName Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty ProcessorId)
$board = (Get-CimInstance -ClassName Win32_BaseBoard -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty SerialNumber)
$bios = (Get-CimInstance -ClassName Win32_BIOS -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty SerialNumber)
[PSCustomObject]@{ cpuId = $cpu; boardSerial = $board; biosSerial = $bios } | ConvertTo-Json -Compress
`

let cachedMachineId: string | null = null

async function getRawFingerprint(): Promise<HwidPayload> {
  const result = await runPowerShellJson<HwidPayload>(HWID_SCRIPT, 10_000)
  if (!result.ok || !result.data) {
    return { cpuId: null, boardSerial: null, biosSerial: null }
  }
  return result.data
}

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim()
}

export async function getMachineId(forceRefresh = false): Promise<string> {
  if (cachedMachineId && !forceRefresh) return cachedMachineId

  const raw = await getRawFingerprint()
  const cpuId = normalize(raw.cpuId)
  const boardSerial = normalize(raw.boardSerial)
  const biosSerial = normalize(raw.biosSerial)

  let seed = [cpuId, boardSerial, biosSerial].join('::')
  if (!cpuId && !boardSerial && !biosSerial) {
    const cpuModel = os.cpus()[0]?.model ?? ''
    seed = ['fallback', os.hostname(), os.arch(), cpuModel, os.platform()].join('::')
  }

  const hash = createHash('sha256').update(seed).digest('hex').toUpperCase()
  const grouped = hash.slice(0, 32).match(/.{1,4}/g)!.join('-')
  cachedMachineId = grouped
  return grouped
}
