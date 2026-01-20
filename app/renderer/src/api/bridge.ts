// Types matching the main process domain models
export interface AppSettings {
  minecraftWorldsPath: string | null
  backupRootPath: string | null
}

export interface WorldRef {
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

export interface BackupResult {
  success: boolean
  timestamp: string
  backupPath: string
  error?: string
}

export interface RestoreResult {
  success: boolean
  restorePointTimestamp: string
  error?: string
}

export interface ManifestData {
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

// Type definition for the API exposed by preload
interface ElectronAPI {
  ping: () => Promise<{ pong: boolean; timestamp: string }>
  settings: {
    get: () => Promise<AppSettings>
    set: (settings: Partial<AppSettings>) => Promise<AppSettings>
    selectFolder: (options?: { title?: string; defaultPath?: string }) => Promise<string | null>
    openPath: (path: string) => Promise<void>
  }
  worlds: {
    scan: () => Promise<WorldRef[]>
    openFolder: (worldPath: string) => Promise<void>
    rename: (worldPath: string, newName: string) => Promise<{ success: boolean; error?: string }>
  }
  backups: {
    createFull: (worldPath: string, worldFolderName: string, displayName: string) => Promise<BackupResult>
    createQuick: (worldPath: string, worldFolderName: string, displayName: string) => Promise<BackupResult>
    list: () => Promise<ManifestData[]>
    restore: (
      worldPath: string,
      worldFolderName: string,
      displayName: string,
      checkpointType: 'full' | 'quick' | 'restorePoints',
      timestamp: string
    ) => Promise<RestoreResult>
    delete: (
      worldFolderName: string,
      checkpointType: 'full' | 'quick' | 'restorePoints',
      timestamp: string
    ) => Promise<{ success: boolean; error?: string }>
    openFolder: (
      worldFolderName: string,
      checkpointType: 'full' | 'quick' | 'restorePoints',
      timestamp: string
    ) => Promise<void>
    restoreToWorld: (
      sourceWorldFolderName: string,
      checkpointType: 'full' | 'quick' | 'restorePoints',
      timestamp: string,
      targetWorldFolderName: string,
      targetDisplayName: string
    ) => Promise<{
      success: boolean
      restorePointTimestamp: string
      seedMismatch: boolean
      sourceSeed: string | null
      targetSeed: string | null
      error?: string
    }>
  }
}

// Extend Window interface
declare global {
  interface Window {
    api: ElectronAPI
  }
}

// Export the API for use in components
export const api: ElectronAPI = window.api
