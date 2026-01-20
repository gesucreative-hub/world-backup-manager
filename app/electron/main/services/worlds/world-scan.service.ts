import { readdirSync, existsSync, readFileSync, statSync } from 'fs'
import { join } from 'path'
import { WorldRef } from '../../domain/models'
import { extractLevelData } from './nbt.service'

/**
 * Scan the minecraftWorlds folder and return a list of world references
 */
export function scanWorlds(minecraftWorldsPath: string): WorldRef[] {
  if (!existsSync(minecraftWorldsPath)) {
    return []
  }

  const worlds: WorldRef[] = []

  try {
    const entries = readdirSync(minecraftWorldsPath, { withFileTypes: true })

    for (const entry of entries) {
      if (!entry.isDirectory()) continue

      const worldPath = join(minecraftWorldsPath, entry.name)
      const levelNamePath = join(worldPath, 'levelname.txt')
      const iconPath = join(worldPath, 'world_icon.jpeg')

      // Read display name from levelname.txt
      let displayName = entry.name // fallback to folder name
      if (existsSync(levelNamePath)) {
        try {
          displayName = readFileSync(levelNamePath, 'utf-8').trim()
        } catch {
          // Keep fallback name
        }
      }

      // Read world icon as base64 data URL
      let iconData: string | null = null
      if (existsSync(iconPath)) {
        try {
          const imageBuffer = readFileSync(iconPath)
          const base64 = imageBuffer.toString('base64')
          iconData = `data:image/jpeg;base64,${base64}`
        } catch {
          // Icon unavailable
        }
      }

      // Extract seed and gamemode from level.dat
      const levelData = extractLevelData(worldPath)

      // Use LevelName from level.dat if available, otherwise keep existing logic
      if (levelData.levelName && levelData.levelName.trim().length > 0) {
        displayName = levelData.levelName
      }

      worlds.push({
        folderName: entry.name,
        displayName,
        fullPath: worldPath,
        iconData,
        seed: levelData.seed,
        gamemode: levelData.gamemode,
        isHardcore: levelData.isHardcore,
        lastPlayed: levelData.lastPlayed ? Number(levelData.lastPlayed) : null,
        levelName: levelData.levelName,
        generator: levelData.generator
      })
    }
  } catch (err) {
    console.error('Failed to scan worlds:', err)
  }

  // Sort by display name
  worlds.sort((a, b) => a.displayName.localeCompare(b.displayName))

  return worlds
}
