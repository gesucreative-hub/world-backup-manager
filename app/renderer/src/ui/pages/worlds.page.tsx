import { useEffect, useState } from 'react'
import { api, WorldRef } from '../../api/bridge'
import { WorldCard } from '../components/world-card'
import { ArrowClockwise, GearSix } from '@phosphor-icons/react'

export function WorldsPage() {
  const [worlds, setWorlds] = useState<WorldRef[]>([])
  const [loading, setLoading] = useState(true)
  const [worldsPath, setWorldsPath] = useState<string | null>(null)

  const loadWorlds = async () => {
    setLoading(true)
    try {
      const settings = await api.settings.get()
      setWorldsPath(settings.minecraftWorldsPath)
      
      if (settings.minecraftWorldsPath) {
        const scannedWorlds = await api.worlds.scan()
        setWorlds(scannedWorlds)
      } else {
        setWorlds([])
      }
    } catch (err) {
      console.error('Failed to load worlds:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadWorlds()
  }, [])

  const handleOpenFolder = async (path: string) => {
    await api.worlds.openFolder(path)
  }

  const handleRefresh = () => {
    loadWorlds()
  }

  // No folder selected
  if (!loading && !worldsPath) {
    return (
      <div className="p-6 h-full overflow-auto">
        <h1 className="text-2xl font-bold mb-6">Worlds</h1>
        <div className="card p-8 text-center max-w-md">
          <div className="text-4xl mb-4">📁</div>
          <h2 className="text-lg font-semibold mb-2">No Folder Selected</h2>
          <p className="text-foreground-muted text-sm mb-4">
            Go to Settings to select your Minecraft worlds folder.
          </p>
          <a href="#/settings" className="btn btn-primary">
            <GearSix size={18} />
            Open Settings
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 h-full overflow-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Worlds</h1>
          <p className="text-sm text-foreground-muted mt-1">
            {worlds.length} world{worlds.length !== 1 ? 's' : ''} found
          </p>
        </div>
        <button onClick={handleRefresh} disabled={loading} className="btn btn-ghost">
          <ArrowClockwise size={18} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center py-12 text-foreground-muted">
          Loading worlds...
        </div>
      )}

      {/* Empty State */}
      {!loading && worlds.length === 0 && worldsPath && (
        <div className="card p-8 text-center">
          <div className="text-4xl mb-4">🌍</div>
          <h2 className="text-lg font-semibold mb-2">No Worlds Found</h2>
          <p className="text-foreground-muted text-sm">
            No Minecraft worlds were found in the selected folder.
          </p>
        </div>
      )}

      {/* Grid Layout */}
      {!loading && worlds.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {worlds.map((world) => (
            <WorldCard
              key={world.folderName}
              world={world}
              onOpenFolder={handleOpenFolder}
              onRename={handleRefresh}
            />
          ))}
        </div>
      )}
    </div>
  )
}
