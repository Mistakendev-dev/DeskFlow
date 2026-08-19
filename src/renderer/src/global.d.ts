import type { IpcChannel, IpcEventChannel, IpcRequestMap, IpcResponseMap } from '@shared/types/ipc'

export {}

declare global {
  interface Window {
    deskflow: {
      invoke<C extends IpcChannel>(channel: C, payload?: IpcRequestMap[C]): Promise<IpcResponseMap[C]>
      on(channel: IpcEventChannel, listener: (payload: unknown) => void): () => void
      channels: Record<string, string>
    }
  }
}
