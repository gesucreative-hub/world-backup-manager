import { existsSync, mkdirSync, copyFileSync } from 'fs'
import { join } from 'path'
import { ensureBackupStructure, addBackupToManifest, getWorldBackupPath } from './manifest.service'
import { generateTimestamp } from './backup.service'

export interface RestoreResult {
  success: boolean
  restorePointTimestamp: string
  error?: string
}

/**
 * Create a restore-point (pre-restore snapshot) before restoring
 */
function createRestorePoint(
  backupRoot: string,
  worldPath: string,
  worldFolderName: string,
  displayName: string
): { success: boolean; timestamp: string; error?: string } {
  const timestamp = generateTimestamp()

  try {
    ensureBackupStructure(backupRoot, worldFolderName)

    const worldBackupPath = getWorldBackupPath(backupRoot, worldFolderName)
    const restorePointPath = join(worldBackupPath, 'restore-points', timestamp)

    mkdirSync(restorePointPath, { recursive: true })

    const levelDatPath = join(worldPath, 'level.dat')
    const levelDatOldPath = join(worldPath, 'level.dat_old')

    if (existsSync(levelDatPath)) {
      copyFileSync(levelDatPath, join(restorePointPath, 'level.dat'))
    }

    if (existsSync(levelDatOldPath)) {
      copyFileSync(levelDatOldPath, join(restorePointPath, 'level.dat_old'))
    }

    // Update manifest
    addBackupToManifest(backupRoot, worldFolderName, displayName, 'restorePoints', timestamp)

    return { success: true, timestamp }
  } catch (err) {
    return {
      success: false,
      timestamp,
      error: err instanceof Error ? err.message : 'Failed to create restore point'
    }
  }
}

/**
 * Restore level.dat files from a checkpoint to the world folder
 */
export function restoreFromCheckpoint(
  backupRoot: string,
  worldPath: string,
  worldFolderName: string,
  displayName: string,
  checkpointType: 'full' | 'quick' | 'restorePoints',
  timestamp: string
): RestoreResult {
  // Step 1: Create restore-point before overwriting
  const restorePoint = createRestorePoint(backupRoot, worldPath, worldFolderName, displayName)
  
  if (!restorePoint.success) {
    return {
      success: false,
      restorePointTimestamp: '',
      error: `Failed to create restore-point: ${restorePoint.error}`
    }
  }

  // Step 2: Find the checkpoint path
  const worldBackupPath = getWorldBackupPath(backupRoot, worldFolderName)
  let checkpointPath: string

  if (checkpointType === 'full') {
    // Full backups have level.dat inside world/ subfolder
    checkpointPath = join(worldBackupPath, 'full', timestamp, 'world')
  } else if (checkpointType === 'quick') {
    checkpointPath = join(worldBackupPath, 'quick', timestamp)
  } else {
    checkpointPath = join(worldBackupPath, 'restore-points', timestamp)
  }

  if (!existsSync(checkpointPath)) {
    return {
      success: false,
      restorePointTimestamp: restorePoint.timestamp,
      error: `Checkpoint not found: ${checkpointPath}`
    }
  }

  // Step 3: Copy level.dat files from checkpoint to world
  try {
    const srcLevelDat = join(checkpointPath, 'level.dat')
    const srcLevelDatOld = join(checkpointPath, 'level.dat_old')
    const destLevelDat = join(worldPath, 'level.dat')
    const destLevelDatOld = join(worldPath, 'level.dat_old')

    if (!existsSync(srcLevelDat)) {
      return {
        success: false,
        restorePointTimestamp: restorePoint.timestamp,
        error: 'level.dat not found in checkpoint'
      }
    }

    copyFileSync(srcLevelDat, destLevelDat)

    if (existsSync(srcLevelDatOld)) {
      copyFileSync(srcLevelDatOld, destLevelDatOld)
    }

    return {
      success: true,
      restorePointTimestamp: restorePoint.timestamp
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    
    // Check for file lock errors
    if (message.includes('EBUSY') || message.includes('EPERM')) {
      return {
        success: false,
        restorePointTimestamp: restorePoint.timestamp,
        error: 'File is locked. Please close Minecraft and try again.'
      }
    }

    return {
      success: false,
      restorePointTimestamp: restorePoint.timestamp,
      error: `Restore failed: ${message}`
    }
  }
}

export interface CrossWorldRestoreResult {
  success: boolean
  restorePointTimestamp: string
  seedMismatch: boolean
  sourceSeed: string | null
  targetSeed: string | null
  error?: string
}

/**
 * Restore level.dat files from a backup to a DIFFERENT world
 * - Creates restore-point for target world
 * - Copies level.dat files
 * - Preserves target world's levelname.txt (display name)
 */
export function restoreToWorld(
  backupRoot: string,
  sourceWorldFolderName: string,
  checkpointType: 'full' | 'quick' | 'restorePoints',
  timestamp: string,
  targetWorldPath: string,
  targetWorldFolderName: string,
  targetDisplayName: string
): CrossWorldRestoreResult {
  const { readFileSync, writeFileSync } = require('fs')
  const { extractLevelData } = require('./nbt.service')
  
  // Step 1: Get source seed from backup's level.dat
  const sourceBackupPath = getWorldBackupPath(backupRoot, sourceWorldFolderName)
  let checkpointPath: string
  
  if (checkpointType === 'full') {
    checkpointPath = join(sourceBackupPath, 'full', timestamp, 'world')
  } else if (checkpointType === 'quick') {
    checkpointPath = join(sourceBackupPath, 'quick', timestamp)
  } else {
    checkpointPath = join(sourceBackupPath, 'restore-points', timestamp)
  }
  
  if (!existsSync(checkpointPath)) {
    return {
      success: false,
      restorePointTimestamp: '',
      seedMismatch: false,
      sourceSeed: null,
      targetSeed: null,
      error: `Checkpoint not found: ${checkpointPath}`
    }
  }
  
  // Get seeds for comparison
  const sourceLevelData = extractLevelData(checkpointPath)
  const targetLevelData = extractLevelData(targetWorldPath)
  const seedMismatch = sourceLevelData.seed !== targetLevelData.seed
  
  // Step 2: Read target's current levelname.txt to preserve it
  const targetLevelNamePath = join(targetWorldPath, 'levelname.txt')
  let preservedName = targetDisplayName
  try {
    if (existsSync(targetLevelNamePath)) {
      preservedName = readFileSync(targetLevelNamePath, 'utf-8').trim()
    }
  } catch {
    // Use displayName as fallback
  }
  
  // Step 3: Create restore-point for target before overwriting
  const restorePoint = createRestorePoint(backupRoot, targetWorldPath, targetWorldFolderName, targetDisplayName)
  
  if (!restorePoint.success) {
    return {
      success: false,
      restorePointTimestamp: '',
      seedMismatch,
      sourceSeed: sourceLevelData.seed,
      targetSeed: targetLevelData.seed,
      error: `Failed to create restore-point: ${restorePoint.error}`
    }
  }
  
  // Step 4: Copy level.dat files from source checkpoint to target world
  try {
    const srcLevelDat = join(checkpointPath, 'level.dat')
    const srcLevelDatOld = join(checkpointPath, 'level.dat_old')
    const destLevelDat = join(targetWorldPath, 'level.dat')
    const destLevelDatOld = join(targetWorldPath, 'level.dat_old')
    
    if (!existsSync(srcLevelDat)) {
      return {
        success: false,
        restorePointTimestamp: restorePoint.timestamp,
        seedMismatch,
        sourceSeed: sourceLevelData.seed,
        targetSeed: targetLevelData.seed,
        error: 'level.dat not found in checkpoint'
      }
    }
    
    copyFileSync(srcLevelDat, destLevelDat)
    
    if (existsSync(srcLevelDatOld)) {
      copyFileSync(srcLevelDatOld, destLevelDatOld)
    }
    
    // Step 5: Restore target's levelname.txt to preserve its display name
    writeFileSync(targetLevelNamePath, preservedName, 'utf-8')
    
    return {
      success: true,
      restorePointTimestamp: restorePoint.timestamp,
      seedMismatch,
      sourceSeed: sourceLevelData.seed,
      targetSeed: targetLevelData.seed
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    
    if (message.includes('EBUSY') || message.includes('EPERM')) {
      return {
        success: false,
        restorePointTimestamp: restorePoint.timestamp,
        seedMismatch,
        sourceSeed: sourceLevelData.seed,
        targetSeed: targetLevelData.seed,
        error: 'File is locked. Please close Minecraft and try again.'
      }
    }
    
    return {
      success: false,
      restorePointTimestamp: restorePoint.timestamp,
      seedMismatch,
      sourceSeed: sourceLevelData.seed,
      targetSeed: targetLevelData.seed,
      error: `Restore failed: ${message}`
    }
  }
}
