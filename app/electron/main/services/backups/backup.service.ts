import { existsSync, mkdirSync, copyFileSync, readdirSync, statSync, writeFileSync } from 'fs'
import { join, basename } from 'path'
import { ensureBackupStructure, addBackupToManifest, getWorldBackupPath } from './manifest.service'

interface MetaData {
  createdAt: string
  type: 'full' | 'quick' | 'restorePoint'
  sourceWorldPath: string
  sourceWorldFolderName: string
  sourceLevelDatSize: number | null
  notes: string
  appVersion: string
}

const APP_VERSION = '0.1.0'

/**
 * Generate timestamp string for backup folder names
 */
export function generateTimestamp(): string {
  const now = new Date()
  const pad = (n: number) => n.toString().padStart(2, '0')
  
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

/**
 * Write meta.json for a backup snapshot
 */
function writeMeta(targetPath: string, meta: MetaData): void {
  const metaPath = join(targetPath, 'meta.json')
  writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8')
}

/**
 * Recursively copy a directory
 */
function copyDirRecursive(src: string, dest: string): void {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true })
  }

  const entries = readdirSync(src, { withFileTypes: true })

  for (const entry of entries) {
    const srcPath = join(src, entry.name)
    const destPath = join(dest, entry.name)

    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath)
    } else {
      copyFileSync(srcPath, destPath)
    }
  }
}

/**
 * Get file size if exists, null otherwise
 */
function getFileSize(filePath: string): number | null {
  try {
    if (existsSync(filePath)) {
      return statSync(filePath).size
    }
  } catch {
    // Ignore
  }
  return null
}

export interface BackupResult {
  success: boolean
  timestamp: string
  backupPath: string
  error?: string
}

/**
 * Create a full backup of a world (copies entire folder)
 */
export function createFullBackup(
  backupRoot: string,
  worldPath: string,
  worldFolderName: string,
  displayName: string
): BackupResult {
  const timestamp = generateTimestamp()
  
  try {
    ensureBackupStructure(backupRoot, worldFolderName)
    
    const worldBackupPath = getWorldBackupPath(backupRoot, worldFolderName)
    const fullBackupPath = join(worldBackupPath, 'full', timestamp)
    const worldDestPath = join(fullBackupPath, 'world')

    // Copy entire world folder
    copyDirRecursive(worldPath, worldDestPath)

    // Write meta.json
    const levelDatPath = join(worldPath, 'level.dat')
    const meta: MetaData = {
      createdAt: new Date().toISOString(),
      type: 'full',
      sourceWorldPath: worldPath,
      sourceWorldFolderName: worldFolderName,
      sourceLevelDatSize: getFileSize(levelDatPath),
      notes: '',
      appVersion: APP_VERSION
    }
    writeMeta(fullBackupPath, meta)

    // Update manifest
    addBackupToManifest(backupRoot, worldFolderName, displayName, 'full', timestamp)

    return { success: true, timestamp, backupPath: fullBackupPath }
  } catch (err) {
    return { 
      success: false, 
      timestamp, 
      backupPath: '', 
      error: err instanceof Error ? err.message : 'Unknown error' 
    }
  }
}

/**
 * Create a quick checkpoint (copies only level.dat files)
 */
export function createQuickCheckpoint(
  backupRoot: string,
  worldPath: string,
  worldFolderName: string,
  displayName: string
): BackupResult {
  const timestamp = generateTimestamp()

  try {
    ensureBackupStructure(backupRoot, worldFolderName)

    const worldBackupPath = getWorldBackupPath(backupRoot, worldFolderName)
    const quickBackupPath = join(worldBackupPath, 'quick', timestamp)

    mkdirSync(quickBackupPath, { recursive: true })

    // Copy level.dat files
    const levelDatPath = join(worldPath, 'level.dat')
    const levelDatOldPath = join(worldPath, 'level.dat_old')

    if (existsSync(levelDatPath)) {
      copyFileSync(levelDatPath, join(quickBackupPath, 'level.dat'))
    } else {
      throw new Error('level.dat not found in world folder')
    }

    if (existsSync(levelDatOldPath)) {
      copyFileSync(levelDatOldPath, join(quickBackupPath, 'level.dat_old'))
    }

    // Write meta.json
    const meta: MetaData = {
      createdAt: new Date().toISOString(),
      type: 'quick',
      sourceWorldPath: worldPath,
      sourceWorldFolderName: worldFolderName,
      sourceLevelDatSize: getFileSize(levelDatPath),
      notes: '',
      appVersion: APP_VERSION
    }
    writeMeta(quickBackupPath, meta)

    // Update manifest
    addBackupToManifest(backupRoot, worldFolderName, displayName, 'quick', timestamp)

    return { success: true, timestamp, backupPath: quickBackupPath }
  } catch (err) {
    return {
      success: false,
      timestamp,
      backupPath: '',
      error: err instanceof Error ? err.message : 'Unknown error'
    }
  }
}
