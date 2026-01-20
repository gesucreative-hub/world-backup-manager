import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Sidebar } from './ui/layout/sidebar'
import { WorldsPage } from './ui/pages/worlds.page'
import { BackupsPage } from './ui/pages/backups.page'
import { SettingsPage } from './ui/pages/settings.page'

export function App() {
  return (
    <HashRouter>
      <div className="flex h-screen">
        <Sidebar />
        <main className="flex-1 overflow-auto bg-surface-800">
          <Routes>
            <Route path="/" element={<Navigate to="/worlds" replace />} />
            <Route path="/worlds" element={<WorldsPage />} />
            <Route path="/backups" element={<BackupsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}
