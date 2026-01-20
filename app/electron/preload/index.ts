import { contextBridge, ipcRenderer } from 'electron'

// Types
interface AppSettings {
  minecraftWorldsPath: string | null
  backupRootPath: string | null
}

interface WorldRef {
  folderName: string
  displayName: string
  fullPath: string
  iconData: string | null
  seed: string | null
  gamemode: number | null
  isHardcore: boolean
  lastPlayed: number | null
  levelName: string | null
  generator: number | null
}

interface BackupResult {
  success: boolean
  timestamp: string
  backupPath: string
  error?: string
}

interface ManifestData {
  schemaVersion: number
  worldFolderName: string
  lastKnownName: string
  lastKnownSeed: string
  lastSeenAt: string
  backups: {
    full: string[]
    quick: string[]
    restorePoints: string[]
  }
}

// Define the API exposed to renderer
const api = {
  // Ping test
  ping: (): Promise<{ pong: boolean; timestamp: string }> => {
    return ipcRenderer.invoke('ping')
  },

  // Settings
  settings: {
    get: (): Promise<AppSettings> => {
      return ipcRenderer.invoke('settings:get')
    },
    set: (settings: Partial<AppSettings>): Promise<AppSettings> => {
      return ipcRenderer.invoke('settings:set', settings)
    },
    selectFolder: (options?: { title?: string; defaultPath?: string }): Promise<string | null> => {
      return ipcRenderer.invoke('settings:selectFolder', options)
    },
    openPath: (path: string): Promise<void> => {
      return ipcRenderer.invoke('settings:openPath', path)
    }
  },

  // Worlds
  worlds: {
    scan: (): Promise<WorldRef[]> => {
      return ipcRenderer.invoke('worlds:scan')
    },
    openFolder: (worldPath: string): Promise<void> => {
      return ipcRenderer.invoke('worlds:openFolder', worldPath)
    },
    rename: (worldPath: string, newName: string): Promise<{ success: boolean; error?: string }> => {
      return ipcRenderer.invoke('worlds:rename', worldPath, newName)
    }
  },

  // Backups
  backups: {
    createFull: (worldPath: string, worldFolderName: string, displayName: string): Promise<BackupResult> => {
      return ipcRenderer.invoke('backups:createFull', worldPath, worldFolderName, displayName)
    },
    createQuick: (worldPath: string, worldFolderName: string, displayName: string): Promise<BackupResult> => {
      return ipcRenderer.invoke('backups:createQuick', worldPath, worldFolderName, displayName)
    },
    list: (): Promise<ManifestData[]> => {
      return ipcRenderer.invoke('backups:list')
    },
    restore: (
      worldPath: string,
      worldFolderName: string,
      displayName: string,
      checkpointType: 'full' | 'quick' | 'restorePoints',
      timestamp: string
    ): Promise<{ success: boolean; restorePointTimestamp: string; error?: string }> => {
      return ipcRenderer.invoke('backups:restore', worldPath, worldFolderName, displayName, checkpointType, timestamp)
    },
    delete: (
      worldFolderName: string,
      checkpointType: 'full' | 'quick' | 'restorePoints',
      timestamp: string
    ): Promise<{ success: boolean; error?: string }> => {
      return ipcRenderer.invoke('backups:delete', worldFolderName, checkpointType, timestamp)
    },
    openFolder: (
      worldFolderName: string,
      checkpointType: 'full' | 'quick' | 'restorePoints',
      timestamp: string
    ): Promise<void> => {
      return ipcRenderer.invoke('backups:openFolder', worldFolderName, checkpointType, timestamp)
    },
    restoreToWorld: (
      sourceWorldFolderName: string,
      checkpointType: 'full' | 'quick' | 'restorePoints',
      timestamp: string,
      targetWorldFolderName: string,
      targetDisplayName: string
    ): Promise<{
      success: boolean
      restorePointTimestamp: string
      seedMismatch: boolean
      sourceSeed: string | null
      targetSeed: string | null
      error?: string
    }> => {
      return ipcRenderer.invoke('backups:restoreToWorld', sourceWorldFolderName, checkpointType, timestamp, targetWorldFolderName, targetDisplayName)
    }
  }
}

// Expose the API to renderer via window.api
contextBridge.exposeInMainWorld('api', api)

// Type definitions for the exposed API
export type ElectronAPI = typeof api



