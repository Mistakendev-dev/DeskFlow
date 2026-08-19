import { useEffect, useState } from 'react'
import { TitleBar } from './components/TitleBar'
import { Sidebar } from './components/Sidebar'
import { ToastContainer } from './components/ToastContainer'
import { LaunchProgressPanel } from './components/LaunchProgressPanel'
import { LicenseGatePage } from './pages/LicenseGatePage'
import { OnboardingWizard } from './pages/OnboardingWizard'
import { DashboardPage } from './pages/DashboardPage'
import { WorkspacesPage } from './pages/WorkspacesPage'
import { WorkspaceEditorPage } from './pages/WorkspaceEditorPage'
import { ApplicationsPage } from './pages/ApplicationsPage'
import { SettingsPage } from './pages/SettingsPage'
import { useLicenseStore } from './stores/useLicenseStore'
import { useSettingsStore } from './stores/useSettingsStore'
import { useNavStore, type Page } from './stores/useNavStore'
import { useLaunchStore } from './stores/useLaunchStore'
import { onLaunchProgress, onNavigate } from './lib/ipc'
import type { LaunchProgressEvent } from '@shared/types/launch'

export default function App() {
  const licenseStatus = useLicenseStore((s) => s.status)
  const loadLicense = useLicenseStore((s) => s.load)
  const settings = useSettingsStore((s) => s.settings)
  const loadSettings = useSettingsStore((s) => s.load)
  const page = useNavStore((s) => s.page)
  const navigate = useNavStore((s) => s.navigate)
  const setProgress = useLaunchStore((s) => s.setProgress)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    Promise.all([loadLicense(), loadSettings()]).then(() => setReady(true))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const offProgress = onLaunchProgress((payload) => setProgress(payload as LaunchProgressEvent))
    const offNav = onNavigate((payload) => {
      if (typeof payload === 'string') navigate(payload as Page)
    })
    return () => {
      offProgress()
      offNav()
    }
  }, [setProgress, navigate])

  if (!ready || !licenseStatus) {
    return <div className="h-screen w-screen bg-base-950" />
  }

  if (!licenseStatus.activated) {
    return <LicenseGatePage onActivated={loadLicense} />
  }

  if (settings && !settings.onboardingCompleted) {
    return <OnboardingWizard onFinish={loadSettings} />
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-base-950 overflow-hidden">
      <TitleBar />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">
          {page === 'dashboard' && <DashboardPage />}
          {page === 'workspaces' && <WorkspacesPage />}
          {page === 'workspace-editor' && <WorkspaceEditorPage />}
          {page === 'applications' && <ApplicationsPage />}
          {page === 'settings' && <SettingsPage />}
        </main>
      </div>
      <ToastContainer />
      <LaunchProgressPanel />
    </div>
  )
}
