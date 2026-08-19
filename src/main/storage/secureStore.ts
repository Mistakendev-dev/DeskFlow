import { safeStorage } from 'electron'
import { readFile, mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { logger } from '../logging/logger'

/** Encrypts small local secrets (the license activation record) at rest via Electron's
 * safeStorage, which is backed by Windows DPAPI. Never used for renderer-facing data. */
export async function readEncryptedJson<T>(filePath: string): Promise<T | null> {
  if (!safeStorage.isEncryptionAvailable()) {
    logger.warn('OS-level encryption is unavailable; skipping encrypted read')
    return null
  }
  try {
    const buffer = await readFile(filePath)
    const decrypted = safeStorage.decryptString(buffer)
    return JSON.parse(decrypted) as T
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') {
      logger.warn(`Failed to read encrypted file ${filePath}: ${(err as Error).message}`)
    }
    return null
  }
}

export async function writeEncryptedJson<T>(filePath: string, data: T): Promise<boolean> {
  if (!safeStorage.isEncryptionAvailable()) {
    logger.warn('OS-level encryption is unavailable; activation was not persisted')
    return false
  }
  const encrypted = safeStorage.encryptString(JSON.stringify(data))
  await mkdir(dirname(filePath), { recursive: true })
  const tmpPath = `${filePath}.tmp`
  await writeFile(tmpPath, encrypted)
  await rename(tmpPath, filePath)
  return true
}
