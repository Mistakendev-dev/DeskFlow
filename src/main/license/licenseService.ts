import { createHash } from 'node:crypto'
import { unlink } from 'node:fs/promises'
import type { LicenseActivationResult, LicenseStatus } from '@shared/types/license'
import { isLicenseKeyFormatValid, normalizeLicenseKey } from '@shared/utilities/licenseKey'
import { getMachineId } from '../native/hwid'
import { activationFilePath } from '../storage/paths'
import { readEncryptedJson, writeEncryptedJson } from '../storage/secureStore'
import { LICENSE_KEY_HASHES } from './keyHashes'
import { logger } from '../logging/logger'

/**
 * DeskFlow requires a one-time license key activation before first use. This is a
 * local, offline check against a fixed, compiled-in set of SHA-256 key hashes — there
 * is no license server. On successful activation the key is bound to this machine's
 * hardware fingerprint (CPU + motherboard serial, see native/hwid.ts) and stored
 * encrypted at rest. If the app is later copied to different hardware, or the
 * fingerprint otherwise changes, activation no longer matches and the key must be
 * re-entered. Because there is no backend, DeskFlow cannot detect or prevent the same
 * key being activated on more than one machine independently — that would require a
 * real activation server.
 */

const RECOGNIZED_HASHES = new Set(LICENSE_KEY_HASHES)

interface ActivationRecord {
  key: string
  machineId: string
  activatedAt: number
}

function hashKey(key: string): string {
  return createHash('sha256').update(key).digest('hex')
}

async function readActivationRecord(): Promise<ActivationRecord | null> {
  return readEncryptedJson<ActivationRecord>(activationFilePath())
}

export async function getLicenseStatus(): Promise<LicenseStatus> {
  const machineId = await getMachineId()
  const record = await readActivationRecord()

  if (!record) {
    return { activated: false, key: null, activatedAt: null, machineId }
  }

  if (record.machineId !== machineId) {
    return { activated: false, key: null, activatedAt: null, machineId }
  }

  return { activated: true, key: record.key, activatedAt: record.activatedAt, machineId }
}

export async function activateLicense(rawKey: string): Promise<LicenseActivationResult> {
  const machineId = await getMachineId()
  const key = normalizeLicenseKey(rawKey)

  if (!isLicenseKeyFormatValid(key)) {
    return {
      success: false,
      error: 'invalid_format',
      message: 'License keys look like DESKFLOW-123456789012.',
      status: { activated: false, key: null, activatedAt: null, machineId }
    }
  }

  if (!RECOGNIZED_HASHES.has(hashKey(key))) {
    return {
      success: false,
      error: 'invalid_key',
      message: 'That license key was not recognized.',
      status: { activated: false, key: null, activatedAt: null, machineId }
    }
  }

  try {
    const record: ActivationRecord = { key, machineId, activatedAt: Date.now() }
    const persisted = await writeEncryptedJson(activationFilePath(), record)
    if (!persisted) {
      return {
        success: false,
        error: 'unknown_error',
        message: 'Could not save activation on this system.',
        status: { activated: false, key: null, activatedAt: null, machineId }
      }
    }
    return {
      success: true,
      status: { activated: true, key, activatedAt: record.activatedAt, machineId }
    }
  } catch (err) {
    logger.error(`License activation failed: ${(err as Error).message}`)
    return {
      success: false,
      error: 'unknown_error',
      message: 'Unexpected error while activating.',
      status: { activated: false, key: null, activatedAt: null, machineId }
    }
  }
}

export async function deactivateLicense(): Promise<LicenseStatus> {
  const machineId = await getMachineId()
  try {
    await unlink(activationFilePath())
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') {
      logger.warn(`Failed to remove activation record: ${(err as Error).message}`)
    }
  }
  return { activated: false, key: null, activatedAt: null, machineId }
}
