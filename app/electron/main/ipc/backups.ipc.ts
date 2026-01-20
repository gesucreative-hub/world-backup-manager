import { ipcMain, shell } from 'electron'
import { createFullBackup, createQuickCheckpoint, BackupResult } from '../services/backups/backup.service'
import { getSetting } from '../services/settings/settings.service'
import { listAllManifests, ManifestData, getWorldBackupPath } from '../services/backups/manifest.service'
import { restoreFromCheckpoint, RestoreResult, restoreToWorld, CrossWorldRestoreResult } from '../services/backups/restore.service'
import { deleteBackup, DeleteResult } from '../services/backups/delete.service'
import { join } from 'path'
import { existsSync } from 'fs'

export function registerBackupsHandlers(): void {
  // Create full backup
  ipcMain.handle('backups:createFull', async (_, worldPath: string, worldFolderName: string, displayName: string): Promise<BackupResult> => {
    const backupRoot = getSetting('backupRootPath')
    
    if (!backupRoot) {
      return { success: false, timestamp: '', backupPath: '', error: 'Backup root path not configured' }
    }

    return createFullBackup(backupRoot, worldPath, worldFolderName, displayName)
  })

  // Create quick checkpoint
  ipcMain.handle('backups:createQuick', async (_, worldPath: string, worldFolderName: string, displayName: string): Promise<BackupResult> => {
    const backupRoot = getSetting('backupRootPath')

    if (!backupRoot) {
      return { success: false, timestamp: '', backupPath: '', error: 'Backup root path not configured' }
    }

    return createQuickCheckpoint(backupRoot, worldPath, worldFolderName, displayName)
  })

  // List all backups
  ipcMain.handle('backups:list', async (): Promise<ManifestData[]> => {
    const backupRoot = getSetting('backupRootPath')

    if (!backupRoot) {
      return []
    }

    return listAllManifests(backupRoot)
  })

  // Restore from checkpoint
  ipcMain.handle('backups:restore', async (
    _,
    worldPath: string,
    worldFolderName: string,
    displayName: string,
    checkpointType: 'full' | 'quick' | 'restorePoints',
    timestamp: string
  ): Promise<RestoreResult> => {
    const backupRoot = getSetting('backupRootPath')

    if (!backupRoot) {
      return { success: false, restorePointTimestamp: '', error: 'Backup root path not configured' }
    }

    return restoreFromCheckpoint(backupRoot, worldPath, worldFolderName, displayName, checkpointType, timestamp)
  })

  // Delete a backup
  ipcMain.handle('backups:delete', async (
    _,
    worldFolderName: string,
    checkpointType: 'full' | 'quick' | 'restorePoints',
    timestamp: string
  ): Promise<DeleteResult> => {
    const backupRoot = getSetting('backupRootPath')

    if (!backupRoot) {
      return { success: false, error: 'Backup root path not configured' }
    }

    return deleteBackup(backupRoot, worldFolderName, checkpointType, timestamp)
  })

  // Open backup folder
  ipcMain.handle('backups:openFolder', async (
    _,
    worldFolderName: string,
    checkpointType: 'full' | 'quick' | 'restorePoints',
    timestamp: string
  ): Promise<void> => {
    const backupRoot = getSetting('backupRootPath')
    if (!backupRoot) return

    const worldBackupPath = getWorldBackupPath(backupRoot, worldFolderName)
    const typeFolder = checkpointType === 'restorePoints' ? 'restore-points' : checkpointType
    const backupPath = join(worldBackupPath, typeFolder, timestamp)
    
    console.log('[OpenFolder] Opening:', backupPath)
    
    if (existsSync(backupPath)) {
      await shell.openPath(backupPath)
    } else {
      console.log('[OpenFolder] Path does not exist, opening parent')
      // Open type folder if specific backup doesn't exist
      const typeFolder = join(worldBackupPath, checkpointType === 'restorePoints' ? 'restore-points' : checkpointType)
      if (existsSync(typeFolder)) {
        await shell.openPath(typeFolder)
      }
    }
  })

  // Restore to a different world
  ipcMain.handle('backups:restoreToWorld', async (
    _,
    sourceWorldFolderName: string,
    checkpointType: 'full' | 'quick' | 'restorePoints',
    timestamp: string,
    targetWorldFolderName: string,
    targetDisplayName: string
  ): Promise<CrossWorldRestoreResult> => {
    const backupRoot = getSetting('backupRootPath')
    const minecraftWorlds = getSetting('minecraftWorldsPath')

    if (!backupRoot || !minecraftWorlds) {
      return {
        success: false,
        restorePointTimestamp: '',
        seedMismatch: false,
        sourceSeed: null,
        targetSeed: null,
        error: 'Paths not configured'
      }
    }

    const targetWorldPath = require('path').join(minecraftWorlds, targetWorldFolderName)
    
    return restoreToWorld(
      backupRoot,
      sourceWorldFolderName,
      checkpointType,
      timestamp,
      targetWorldPath,
      targetWorldFolderName,
      targetDisplayName
    )
  })
}



