import { contextBridge, ipcRenderer } from 'electron'
import { IPC, IPC_EVENTS } from '@shared/types/ipc'
import type { IpcChannel, IpcEventChannel, IpcRequestMap, IpcResponseMap } from '@shared/types/ipc'

const INVOKE_CHANNELS = new Set<string>(Object.values(IPC))
const EVENT_CHANNELS = new Set<string>(Object.values(IPC_EVENTS))

function invoke<C extends IpcChannel>(channel: C, payload?: IpcRequestMap[C]): Promise<IpcResponseMap[C]> {
  if (!INVOKE_CHANNELS.has(channel)) {
    return Promise.reject(new Error(`Blocked call to unknown IPC channel: ${channel}`))
  }
  return ipcRenderer.invoke(channel, payload)
}

function on(channel: IpcEventChannel, listener: (payload: unknown) => void): () => void {
  if (!EVENT_CHANNELS.has(channel)) {
    throw new Error(`Blocked subscription to unknown IPC event: ${channel}`)
  }
  const wrapped = (_event: Electron.IpcRendererEvent, payload: unknown): void => listener(payload)
  ipcRenderer.on(channel, wrapped)
  return () => ipcRenderer.removeListener(channel, wrapped)
}

const deskflowApi = {
  invoke,
  on,
  channels: { ...IPC, ...IPC_EVENTS }
}

export type DeskflowApi = typeof deskflowApi

contextBridge.exposeInMainWorld('deskflow', deskflowApi)
