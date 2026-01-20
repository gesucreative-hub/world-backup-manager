import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { AppSettings, DEFAULT_SETTINGS } from '../../domain/models'

const SETTINGS_FILE = 'settings.json'

function getSettingsPath(): string {
  return join(app.getPath('userData'), SETTINGS_FILE)
}

/** Load settings from disk */
export function loadSettings(): AppSettings {
  const settingsPath = getSettingsPath()
  
  if (!existsSync(settingsPath)) {
    return { ...DEFAULT_SETTINGS }
  }

  try {
    const data = readFileSync(settingsPath, 'utf-8')
    const parsed = JSON.parse(data)
    return {
      ...DEFAULT_SETTINGS,
      ...parsed
    }
  } catch (err) {
    console.error('Failed to load settings:', err)
    return { ...DEFAULT_SETTINGS }
  }
}

/** Save settings to disk */
export function saveSettings(settings: Partial<AppSettings>): AppSettings {
  const settingsPath = getSettingsPath()
  const current = loadSettings()
  const updated = { ...current, ...settings }

  try {
    // Ensure directory exists
    const dir = dirname(settingsPath)
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true })
    }
    
    writeFileSync(settingsPath, JSON.stringify(updated, null, 2), 'utf-8')
  } catch (err) {
    console.error('Failed to save settings:', err)
  }

  return updated
}

/** Get a specific setting value */
export function getSetting<K extends keyof AppSettings>(key: K): AppSettings[K] {
  const settings = loadSettings()
  return settings[key]
}

/** Set a specific setting value */
export function setSetting<K extends keyof AppSettings>(
  key: K,
  value: AppSettings[K]
): AppSettings {
  return saveSettings({ [key]: value })
}
