import { ipcMain, dialog, shell } from 'electron'
import { loadSettings, saveSettings } from '../services/settings/settings.service'
import { AppSettings } from '../domain/models'

export function registerSettingsHandlers(): void {
  // Get all settings
  ipcMain.handle('settings:get', async (): Promise<AppSettings> => {
    return loadSettings()
  })

  // Update settings
  ipcMain.handle('settings:set', async (_, settings: Partial<AppSettings>): Promise<AppSettings> => {
    return saveSettings(settings)
  })

  // Open folder picker dialog
  ipcMain.handle('settings:selectFolder', async (_, options?: {
    title?: string
    defaultPath?: string
  }): Promise<string | null> => {
    const result = await dialog.showOpenDialog({
      title: options?.title ?? 'Select Folder',
      defaultPath: options?.defaultPath,
      properties: ['openDirectory']
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    return result.filePaths[0]
  })

  // Open path in file explorer
  ipcMain.handle('settings:openPath', async (_, path: string): Promise<void> => {
    await shell.openPath(path)
  })
}
