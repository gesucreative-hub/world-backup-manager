import { existsSync, writeFileSync } from 'fs'
import { join } from 'path'

export interface RenameResult {
  success: boolean
  error?: string
}

/**
 * Rename a world by updating its levelname.txt file
 */
export function renameWorld(worldPath: string, newName: string): RenameResult {
  if (!newName || newName.trim().length === 0) {
    return { success: false, error: 'Name cannot be empty' }
  }

  const levelNamePath = join(worldPath, 'levelname.txt')

  if (!existsSync(worldPath)) {
    return { success: false, error: 'World folder not found' }
  }

  try {
    writeFileSync(levelNamePath, newName.trim(), 'utf-8')
    return { success: true }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to rename world'
    }
  }
}
