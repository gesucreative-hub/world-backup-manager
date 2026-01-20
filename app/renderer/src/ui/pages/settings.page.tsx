import { useEffect, useState } from 'react'
import { api, AppSettings } from '../../api/bridge'
import { FolderOpen, FloppyDisk, PencilSimple } from '@phosphor-icons/react'

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [loading, setLoading] = useState(true)

  const loadSettings = async () => {
    try {
      const s = await api.settings.get()
      setSettings(s)
    } catch (err) {
      console.error('Failed to load settings:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const handleSelectWorldsFolder = async () => {
    const path = await api.settings.selectFolder({
      title: 'Select Minecraft Worlds Folder'
    })
    
    if (path) {
      const updated = await api.settings.set({ minecraftWorldsPath: path })
      setSettings(updated)
    }
  }

  const handleOpenWorldsFolder = async () => {
    if (settings?.minecraftWorldsPath) {
      await api.settings.openPath(settings.minecraftWorldsPath)
    }
  }

  const handleSelectBackupFolder = async () => {
    const path = await api.settings.selectFolder({
      title: 'Select Backup Root Folder'
    })

    if (path) {
      const updated = await api.settings.set({ backupRootPath: path })
      setSettings(updated)
    }
  }

  const handleOpenBackupFolder = async () => {
    if (settings?.backupRootPath) {
      await api.settings.openPath(settings.backupRootPath)
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">Settings</h1>
        <p className="text-foreground-muted">Loading...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      {/* Minecraft Worlds Path */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-foreground-muted mb-3">
          Minecraft Worlds Folder
        </h2>
        
        {settings?.minecraftWorldsPath ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-canvas rounded-btn px-3 py-2">
              <FolderOpen size={18} className="text-primary flex-shrink-0" />
              <code className="text-sm text-foreground-muted truncate flex-1">
                {settings.minecraftWorldsPath}
              </code>
            </div>
            <div className="flex gap-2">
              <button onClick={handleSelectWorldsFolder} className="btn btn-ghost text-sm">
                <PencilSimple size={16} />
                Change
              </button>
              <button onClick={handleOpenWorldsFolder} className="btn btn-ghost text-sm">
                <FolderOpen size={16} />
                Open
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-foreground-muted text-sm">
              Select the folder where Minecraft stores your worlds.
            </p>
            <button onClick={handleSelectWorldsFolder} className="btn btn-primary">
              <FolderOpen size={18} />
              Select Folder
            </button>
          </div>
        )}
      </div>

      {/* Backup Root Path */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-foreground-muted mb-3">
          Backup Folder
        </h2>
        
        {settings?.backupRootPath ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-canvas rounded-btn px-3 py-2">
              <FloppyDisk size={18} className="text-primary flex-shrink-0" />
              <code className="text-sm text-foreground-muted truncate flex-1">
                {settings.backupRootPath}
              </code>
            </div>
            <div className="flex gap-2">
              <button onClick={handleSelectBackupFolder} className="btn btn-ghost text-sm">
                <PencilSimple size={16} />
                Change
              </button>
              <button onClick={handleOpenBackupFolder} className="btn btn-ghost text-sm">
                <FloppyDisk size={16} />
                Open
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-foreground-muted text-sm">
              Select where to store your world backups and checkpoints.
            </p>
            <p className="text-foreground-dim text-xs">
              Recommended: <code className="text-primary">Documents\MWMB Backups</code>
            </p>
            <button onClick={handleSelectBackupFolder} className="btn btn-primary">
              <FolderOpen size={18} />
              Select Folder
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
