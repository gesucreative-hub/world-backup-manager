import { ipcMain, shell } from 'electron'
import { scanWorlds } from '../services/worlds/world-scan.service'
import { getSetting } from '../services/settings/settings.service'
import { WorldRef } from '../domain/models'
import { renameWorld, RenameResult } from '../services/worlds/rename.service'

export function registerWorldsHandlers(): void {
  // Scan worlds in the configured minecraftWorlds folder
  ipcMain.handle('worlds:scan', async (): Promise<WorldRef[]> => {
    const worldsPath = getSetting('minecraftWorldsPath')
    
    if (!worldsPath) {
      return []
    }

    return scanWorlds(worldsPath)
  })

  // Open a world folder in file explorer
  ipcMain.handle('worlds:openFolder', async (_, worldPath: string): Promise<void> => {
    await shell.openPath(worldPath)
  })

  // Rename a world
  ipcMain.handle('worlds:rename', async (_, worldPath: string, newName: string): Promise<RenameResult> => {
    return renameWorld(worldPath, newName)
  })
}

