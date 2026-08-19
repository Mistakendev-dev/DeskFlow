import type { Workspace } from '@shared/types/workspace'
import { createEmptyWorkspace } from '@shared/types/workspace'
import { generateId } from '@shared/utilities/id'
import { readJsonFile, writeJsonFile } from './jsonStore'
import { workspacesFilePath } from './paths'

let cache: Workspace[] | null = null

async function load(): Promise<Workspace[]> {
  if (cache) return cache
  cache = await readJsonFile<Workspace[]>(workspacesFilePath(), [])
  return cache
}

async function persist(): Promise<void> {
  if (!cache) return
  await writeJsonFile(workspacesFilePath(), cache)
}

export async function listWorkspaces(): Promise<Workspace[]> {
  const workspaces = await load()
  return [...workspaces].sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getWorkspace(id: string): Promise<Workspace | null> {
  const workspaces = await load()
  return workspaces.find((w) => w.id === id) ?? null
}

export async function createWorkspace(name: string, description = ''): Promise<Workspace> {
  const workspaces = await load()
  const workspace = createEmptyWorkspace(generateId('ws'), name.trim() || 'New Workspace')
  workspace.description = description
  workspaces.push(workspace)
  await persist()
  return workspace
}

export async function updateWorkspace(workspace: Workspace): Promise<Workspace> {
  const workspaces = await load()
  const index = workspaces.findIndex((w) => w.id === workspace.id)
  const updated: Workspace = { ...workspace, updatedAt: Date.now() }
  if (index === -1) {
    workspaces.push(updated)
  } else {
    workspaces[index] = updated
  }
  await persist()
  return updated
}

export async function deleteWorkspace(id: string): Promise<boolean> {
  const workspaces = await load()
  const index = workspaces.findIndex((w) => w.id === id)
  if (index === -1) return false
  workspaces.splice(index, 1)
  await persist()
  return true
}

export async function duplicateWorkspace(id: string): Promise<Workspace | null> {
  const source = await getWorkspace(id)
  if (!source) return null
  const workspaces = await load()
  const now = Date.now()
  const copy: Workspace = {
    ...source,
    id: generateId('ws'),
    name: `${source.name} Copy`,
    applications: source.applications.map((a) => ({ ...a, id: generateId('la') })),
    websites: source.websites.map((w) => ({ ...w, id: generateId('lw') })),
    createdAt: now,
    updatedAt: now,
    lastLaunched: null
  }
  workspaces.push(copy)
  await persist()
  return copy
}

export async function replaceAllWorkspaces(list: Workspace[]): Promise<void> {
  cache = list
  await persist()
}

export async function markLaunched(id: string): Promise<void> {
  const workspaces = await load()
  const workspace = workspaces.find((w) => w.id === id)
  if (!workspace) return
  workspace.lastLaunched = Date.now()
  await persist()
}
