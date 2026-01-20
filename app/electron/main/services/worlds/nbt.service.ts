import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

/**
 * NBT Tag types
 */
const TAG_END = 0
const TAG_BYTE = 1
const TAG_SHORT = 2
const TAG_INT = 3
const TAG_LONG = 4
const TAG_FLOAT = 5
const TAG_DOUBLE = 6
const TAG_BYTE_ARRAY = 7
const TAG_STRING = 8
const TAG_LIST = 9
const TAG_COMPOUND = 10
const TAG_INT_ARRAY = 11
const TAG_LONG_ARRAY = 12

export interface LevelData {
  seed: string | null
  gamemode: number | null // 0=Survival, 1=Creative, 2=Adventure, 3=Spectator
  isHardcore: boolean
  lastPlayed: bigint | null
  levelName: string | null
  generator: number | null // 0=Old, 1=Infinite, 2=Flat
}

/**
 * Simple NBT reader for Bedrock little-endian format
 */
class NbtReader {
  private buffer: Buffer
  private offset: number
  private found: { 
    seed?: bigint; 
    gamemode?: number; 
    hardcore?: boolean;
    lastPlayed?: bigint;
    levelName?: string;
    generator?: number;
  } = {}

  constructor(buffer: Buffer) {
    this.buffer = buffer
    this.offset = 0
  }

  readByte(): number {
    return this.buffer.readUInt8(this.offset++)
  }

  readSignedByte(): number {
    return this.buffer.readInt8(this.offset++)
  }

  readShort(): number {
    const val = this.buffer.readInt16LE(this.offset)
    this.offset += 2
    return val
  }

  readInt(): number {
    const val = this.buffer.readInt32LE(this.offset)
    this.offset += 4
    return val
  }

  readLong(): bigint {
    const val = this.buffer.readBigInt64LE(this.offset)
    this.offset += 8
    return val
  }

  readFloat(): number {
    const val = this.buffer.readFloatLE(this.offset)
    this.offset += 4
    return val
  }

  readDouble(): number {
    const val = this.buffer.readDoubleLE(this.offset)
    this.offset += 8
    return val
  }

  readString(): string {
    const length = this.buffer.readUInt16LE(this.offset)
    this.offset += 2
    const str = this.buffer.toString('utf8', this.offset, this.offset + length)
    this.offset += length
    return str
  }

  /**
   * Read a tag value based on type
   */
  readTag(tagType: number, name: string): void {
    switch (tagType) {
      case TAG_BYTE: {
        const val = this.readSignedByte()
        // Check for gamemode (stored as GameType in Bedrock)
        if (name === 'GameType') {
          this.found.gamemode = val
        }
        // Check for hardcore mode (various field names)
        if (name === 'hardcore' || name === 'Hardcore' || name === 'isHardcore' || name === 'IsHardcore') {
          this.found.hardcore = val !== 0
        }
        break
      }

      case TAG_SHORT:
        this.offset += 2
        break

      case TAG_INT: {
        const val = this.readInt()
        // Gamemode can also be int in some versions
        if (name === 'GameType' && this.found.gamemode === undefined) {
          this.found.gamemode = val
        }
        // Hardcore can also be int in some versions
        if ((name === 'hardcore' || name === 'Hardcore' || name === 'isHardcore' || name === 'IsHardcore') && this.found.hardcore === undefined) {
          this.found.hardcore = val !== 0
        }
        // Generator type
        if (name === 'Generator') {
          this.found.generator = val
        }
        break
      }

      case TAG_LONG: {
        const val = this.readLong()
        if (name === 'RandomSeed') {
          this.found.seed = val
        }
        if (name === 'LastPlayed') {
          this.found.lastPlayed = val
        }
        break
      }

      case TAG_FLOAT:
        this.offset += 4
        break

      case TAG_DOUBLE:
        this.offset += 8
        break

      case TAG_BYTE_ARRAY: {
        const length = this.readInt()
        this.offset += length
        break
      }

      case TAG_STRING: {
        const val = this.readString()
        if (name === 'LevelName') {
          this.found.levelName = val
        }
        break
      }

      case TAG_LIST: {
        const itemType = this.readByte()
        const length = this.readInt()
        for (let i = 0; i < length; i++) {
          this.readTag(itemType, '')
        }
        break
      }

      case TAG_COMPOUND:
        this.readCompound()
        break

      case TAG_INT_ARRAY: {
        const length = this.readInt()
        this.offset += length * 4
        break
      }

      case TAG_LONG_ARRAY: {
        const length = this.readInt()
        this.offset += length * 8
        break
      }

      default:
        throw new Error(`Unknown tag type: ${tagType}`)
    }
  }

  /**
   * Read a compound tag
   */
  readCompound(): void {
    while (true) {
      const tagType = this.readByte()
      if (tagType === TAG_END) {
        return
      }

      const name = this.readString()
      this.readTag(tagType, name)
    }
  }

  getFound() {
    return this.found
  }
}

/**
 * Extract level data from a Bedrock level.dat file
 * @param worldPath Path to the world folder
 * @returns LevelData with seed and gamemode
 */
export function extractLevelData(worldPath: string): LevelData {
  const levelDatPath = join(worldPath, 'level.dat')

  if (!existsSync(levelDatPath)) {
    return { seed: null, gamemode: null, isHardcore: false, lastPlayed: null, levelName: null, generator: null }
  }

  try {
    const buffer = readFileSync(levelDatPath)

    // Bedrock level.dat has an 8-byte header
    if (buffer.length < 8) {
      return { seed: null, gamemode: null, isHardcore: false, lastPlayed: null, levelName: null, generator: null }
    }

    // Skip the 8-byte header
    const nbtData = buffer.subarray(8)
    const reader = new NbtReader(nbtData)

    // Read the root compound tag type
    const rootType = reader.readByte()
    if (rootType !== TAG_COMPOUND) {
      return { seed: null, gamemode: null, isHardcore: false, lastPlayed: null, levelName: null, generator: null }
    }

    // Read root tag name (usually empty)
    reader.readString()

    // Parse the compound
    reader.readCompound()

    const found = reader.getFound()

    return {
      seed: found.seed !== undefined ? found.seed.toString() : null,
      gamemode: found.gamemode !== undefined ? found.gamemode : null,
      isHardcore: found.hardcore === true,
      lastPlayed: found.lastPlayed !== undefined ? found.lastPlayed : null,
      levelName: found.levelName || null,
      generator: found.generator !== undefined ? found.generator : null
    }
  } catch (err) {
    return { seed: null, gamemode: null, isHardcore: false, lastPlayed: null, levelName: null, generator: null }
  }
}

// Legacy function for backward compatibility
export function extractSeed(worldPath: string): string | null {
  return extractLevelData(worldPath).seed
}
