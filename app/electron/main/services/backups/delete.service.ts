import { existsSync, rmSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { getWorldBackupPath, ManifestData } from './manifest.service'

export interface DeleteResult {
  success: boolean
  error?: string
}

/**
 * Delete a backup and update the manifest
 */
export function deleteBackup(
  backupRoot: string,
  worldFolderName: string,
  checkpointType: 'full' | 'quick' | 'restorePoints',
  timestamp: string
): DeleteResult {
  try {
    const worldBackupPath = getWorldBackupPath(backupRoot, worldFolderName)
    
    // Determine folder name based on type
    const typeFolder = checkpointType === 'restorePoints' ? 'restore-points' : checkpointType
    const backupPath = join(worldBackupPath, typeFolder, timestamp)

    console.log('[Delete] Attempting to delete:', backupPath)

    if (!existsSync(backupPath)) {
      console.log('[Delete] Path does NOT exist:', backupPath)
      return { success: false, error: `Backup not found: ${backupPath}` }
    }

    // Delete the backup folder
    rmSync(backupPath, { recursive: true, force: true })

    // Update manifest to remove the timestamp
    const manifestPath = join(worldBackupPath, 'manifest.json')
    if (existsSync(manifestPath)) {
      try {
        const manifest: ManifestData = JSON.parse(readFileSync(manifestPath, 'utf-8'))
        manifest.backups[checkpointType] = manifest.backups[checkpointType].filter(ts => ts !== timestamp)
        writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8')
      } catch {
        // Continue even if manifest update fails
      }
    }

    return { success: true }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to delete backup'
    }
  }
}
