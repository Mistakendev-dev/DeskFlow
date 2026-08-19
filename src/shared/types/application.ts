export interface DetectedApplication {
  id: string
  name: string
  executablePath: string
  iconDataUrl?: string
  isRunning: boolean
  pid?: number
  windowTitle?: string
}
