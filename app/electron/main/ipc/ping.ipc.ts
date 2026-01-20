import { ipcMain } from 'electron'

export function registerPingHandler(): void {
  ipcMain.handle('ping', async () => {
    return {
      pong: true,
      timestamp: new Date().toISOString()
    }
  })
}
