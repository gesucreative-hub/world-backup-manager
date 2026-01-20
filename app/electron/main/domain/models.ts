/**
 * Domain models for Minecraft World Manager
 */

/** Reference to a Minecraft world directory */
export interface WorldRef {
  /** Folder name (unique ID, e.g. "abc123xyz") */
  folderName: string
  /** Display name from levelname.txt */
  displayName: string
  /** Full path to world folder */
  fullPath: string
  /** Base64-encoded world icon data (data URL), null if no icon */
  iconData: string | null
  /** World seed from level.dat, null if unavailable */
  seed: string | null
  /** Gamemode: 0=Survival, 1=Creative, 2=Adventure, null if unavailable */
  gamemode: number | null
  /** Whether hardcore mode is enabled */
  isHardcore: boolean
  /** Last time the world was played (UNIX timestamp in seconds), null if unavailable */
  lastPlayed: number | null
  /** Map name from level.dat */
  levelName: string | null
  /** Generator type (0=Old, 1=Infinite, 2=Flat) */
  generator: number | null
}

/** Application settings */
export interface AppSettings {
  /** Path to minecraftWorlds folder */
  minecraftWorldsPath: string | null
  /** Path to backup root folder */
  backupRootPath: string | null
}

/** Default settings */
export const DEFAULT_SETTINGS: AppSettings = {
  minecraftWorldsPath: null,
  backupRootPath: null
}
