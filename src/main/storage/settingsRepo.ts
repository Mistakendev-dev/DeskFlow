import type { AppSettings } from '@shared/types/settings'
import { DEFAULT_SETTINGS } from '@shared/types/settings'
import { deepMerge, type DeepPartial } from '@shared/utilities/deepMerge'
import { readJsonFile, writeJsonFile } from './jsonStore'
import { settingsFilePath } from './paths'

let cache: AppSettings | null = null

async function load(): Promise<AppSettings> {
  if (cache) return cache
  cache = await readJsonFile<AppSettings>(settingsFilePath(), DEFAULT_SETTINGS)
  return cache
}

export async function getSettings(): Promise<AppSettings> {
  return load()
}

export async function updateSettings(patch: DeepPartial<AppSettings>): Promise<AppSettings> {
  const current = await load()
  cache = deepMerge(current, patch)
  await writeJsonFile(settingsFilePath(), cache)
  return cache
}

export async function resetSettings(): Promise<AppSettings> {
  cache = { ...DEFAULT_SETTINGS }
  await writeJsonFile(settingsFilePath(), cache)
  return cache
}
