import { existsSync } from 'node:fs'
import type { BrowserChoice } from '@shared/types/workspace'

const CANDIDATES: Record<Exclude<BrowserChoice, 'default'>, string[]> = {
  chrome: [
    `${process.env['ProgramFiles']}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env['ProgramFiles(x86)']}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env['LOCALAPPDATA']}\\Google\\Chrome\\Application\\chrome.exe`
  ],
  edge: [
    `${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${process.env['ProgramFiles']}\\Microsoft\\Edge\\Application\\msedge.exe`
  ],
  firefox: [
    `${process.env['ProgramFiles']}\\Mozilla Firefox\\firefox.exe`,
    `${process.env['ProgramFiles(x86)']}\\Mozilla Firefox\\firefox.exe`
  ]
}

const EXE_NAME: Record<Exclude<BrowserChoice, 'default'>, string> = {
  chrome: 'chrome',
  edge: 'msedge',
  firefox: 'firefox'
}

export function findBrowserExecutable(browser: Exclude<BrowserChoice, 'default'>): string | null {
  const candidates = CANDIDATES[browser]
  return candidates.find((path) => existsSync(path)) ?? null
}

export function browserExeName(browser: Exclude<BrowserChoice, 'default'>): string {
  return EXE_NAME[browser]
}
