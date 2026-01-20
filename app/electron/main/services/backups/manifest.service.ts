import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'fs'
import { join } from 'path'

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

const DEFAULT_MANIFEST: Omit<ManifestData, 'worldFolderName' | 'lastKnownName'> = {
  schemaVersion: 1,
  lastKnownSeed: 'Unknown',
  lastSeenAt: new Date().toISOString(),
  backups: {
    full: [],
    quick: [],
    restorePoints: []
  }
}

/**
 * Get the path to a world's backup directory
 */
export function getWorldBackupPath(backupRoot: string, worldFolderName: string): string {
  return join(backupRoot, 'mwmb', 'backups', worldFolderName)
}

/**
 * Ensure the backup directory structure exists
 */
export function ensureBackupStructure(backupRoot: string, worldFolderName: string): string {
  const worldBackupPath = getWorldBackupPath(backupRoot, worldFolderName)
  
  const dirs = [
    worldBackupPath,
    join(worldBackupPath, 'full'),
    join(worldBackupPath, 'quick'),
    join(worldBackupPath, 'restore-points')
  ]

  for (const dir of dirs) {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true })
    }
  }

  return worldBackupPath
}

/**
 * Read manifest for a world, or create default if not exists
 */
export function readManifest(backupRoot: string, worldFolderName: string, displayName: string): ManifestData {
  const worldBackupPath = getWorldBackupPath(backupRoot, worldFolderName)
  const manifestPath = join(worldBackupPath, 'manifest.json')

  if (existsSync(manifestPath)) {
    try {
      const data = readFileSync(manifestPath, 'utf-8')
      return JSON.parse(data)
    } catch {
      // Fall through to create new
    }
  }

  return {
    ...DEFAULT_MANIFEST,
    worldFolderName,
    lastKnownName: displayName,
    lastSeenAt: new Date().toISOString()
  }
}

/**
 * Write manifest for a world
 */
export function writeManifest(backupRoot: string, manifest: ManifestData): void {
  const worldBackupPath = getWorldBackupPath(backupRoot, manifest.worldFolderName)
  ensureBackupStructure(backupRoot, manifest.worldFolderName)
  
  const manifestPath = join(worldBackupPath, 'manifest.json')
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8')
}

/**
 * Add a backup entry to the manifest
 */
export function addBackupToManifest(
  backupRoot: string,
  worldFolderName: string,
  displayName: string,
  type: 'full' | 'quick' | 'restorePoints',
  timestamp: string
): ManifestData {
  const manifest = readManifest(backupRoot, worldFolderName, displayName)
  
  manifest.backups[type].push(timestamp)
  manifest.lastSeenAt = new Date().toISOString()
  manifest.lastKnownName = displayName
  
  writeManifest(backupRoot, manifest)
  return manifest
}

/**
 * List all world manifests in the backup root
 */
export function listAllManifests(backupRoot: string): ManifestData[] {
  const backupsPath = join(backupRoot, 'mwmb', 'backups')
  
  if (!existsSync(backupsPath)) {
    return []
  }

  const manifests: ManifestData[] = []

  try {
    const worldFolders = readdirSync(backupsPath, { withFileTypes: true })
    
    for (const folder of worldFolders) {
      if (!folder.isDirectory()) continue

      const manifestPath = join(backupsPath, folder.name, 'manifest.json')
      if (existsSync(manifestPath)) {
        try {
          const data = readFileSync(manifestPath, 'utf-8')
          const manifest: ManifestData = JSON.parse(data)
          
          // Validate that backup folders actually exist, filter out orphaned entries
          let needsUpdate = false
          const worldBackupPath = join(backupsPath, folder.name)
          
          // Check full backups
          manifest.backups.full = manifest.backups.full.filter(ts => {
            const exists = existsSync(join(worldBackupPath, 'full', ts))
            if (!exists) needsUpdate = true
            return exists
          })
          
          // Check quick backups
          manifest.backups.quick = manifest.backups.quick.filter(ts => {
            const exists = existsSync(join(worldBackupPath, 'quick', ts))
            if (!exists) needsUpdate = true
            return exists
          })
          
          // Check restore points
          manifest.backups.restorePoints = manifest.backups.restorePoints.filter(ts => {
            const exists = existsSync(join(worldBackupPath, 'restore-points', ts))
            if (!exists) needsUpdate = true
            return exists
          })
          
          // Update manifest if orphaned entries were removed
          if (needsUpdate) {
            console.log(`[Manifest] Cleaned orphaned entries for ${manifest.worldFolderName}`)
            writeManifest(backupRoot, manifest)
          }
          
          manifests.push(manifest)
        } catch {
          // Skip invalid manifests
        }
      }
    }
  } catch {
    // Return empty if directory can't be read
  }

  return manifests
}
