import { useState } from 'react'
import { WorldRef, api } from '../../api/bridge'
import { Lightning, FloppyDisk, FolderOpen, PencilSimple, Copy, Sword, Wrench, Compass, Eye, Skull, Plant, Clock, Globe } from '@phosphor-icons/react'
import { formatRelativeTime } from '../../utils/date'

interface WorldCardProps {
  world: WorldRef
  onOpenFolder: (path: string) => void
  onBackupComplete?: () => void
  onRename?: () => void
}

export function WorldCard({ world, onOpenFolder, onBackupComplete, onRename }: WorldCardProps) {
  const [loading, setLoading] = useState<'full' | 'quick' | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState(world.displayName)

  const handleFullBackup = async () => {
    setLoading('full')
    setMessage(null)
    try {
      const result = await api.backups.createFull(world.fullPath, world.folderName, world.displayName)
      if (result.success) {
        setMessage({ type: 'success', text: 'Full backup created' })
        onBackupComplete?.()
      } else {
        setMessage({ type: 'error', text: result.error || 'Backup failed' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Backup failed' })
    } finally {
      setLoading(null)
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleQuickCheckpoint = async () => {
    setLoading('quick')
    setMessage(null)
    try {
      const result = await api.backups.createQuick(world.fullPath, world.folderName, world.displayName)
      if (result.success) {
        setMessage({ type: 'success', text: 'Checkpoint created' })
        onBackupComplete?.()
      } else {
        setMessage({ type: 'error', text: result.error || 'Failed' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed' })
    } finally {
      setLoading(null)
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleRename = async () => {
    if (!editName || editName.trim() === world.displayName) {
      setEditing(false)
      setEditName(world.displayName)
      return
    }

    try {
      const result = await api.worlds.rename(world.fullPath, editName.trim())
      if (result.success) {
        setMessage({ type: 'success', text: 'Renamed!' })
        onRename?.()
        setEditing(false)
      } else {
        setMessage({ type: 'error', text: result.error || 'Rename failed' })
        setEditName(world.displayName)
        setEditing(false)
      }
    } catch {
      setMessage({ type: 'error', text: 'Rename failed' })
      setEditName(world.displayName)
      setEditing(false)
    }
  }

  const copySeed = () => {
    if (world.seed) {
      navigator.clipboard.writeText(world.seed)
      setMessage({ type: 'success', text: 'Seed copied!' })
      setTimeout(() => setMessage(null), 2000)
    }
  }

  const GamemodeIcon = world.gamemode === 0 ? Sword :
                       world.gamemode === 1 ? Wrench :
                       world.gamemode === 2 ? Compass : Eye

  return (
    <div className="card-interactive flex flex-col overflow-hidden group">
      {/* Large World Icon */}
      <div className="relative aspect-video bg-canvas overflow-hidden">
        {world.iconData ? (
          <img
            src={world.iconData}
            alt={world.displayName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl bg-surface-100">
            🌍
          </div>
        )}
        
        {/* Hardcore overlay */}
        {world.isHardcore && (
          <div className="absolute top-2 left-2 badge bg-danger text-white">
            <Skull size={12} weight="fill" />
            Hardcore
          </div>
        )}

        {/* Hover action buttons */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button
            onClick={handleQuickCheckpoint}
            disabled={loading !== null}
            className="btn btn-primary text-sm"
            title="Quick Checkpoint"
          >
            <Lightning size={16} weight="fill" />
            {loading === 'quick' ? '...' : 'Quick'}
          </button>
          <button
            onClick={handleFullBackup}
            disabled={loading !== null}
            className="btn btn-ghost bg-surface/80 text-sm"
            title="Full Backup"
          >
            <FloppyDisk size={16} />
            {loading === 'full' ? '...' : 'Full'}
          </button>
        </div>
      </div>

      {/* Card Info */}
      <div className="p-3 flex-1 flex flex-col">
        {/* Title with edit */}
        {editing ? (
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRename()
              if (e.key === 'Escape') {
                setEditing(false)
                setEditName(world.displayName)
              }
            }}
            autoFocus
            className="font-semibold text-foreground bg-canvas px-2 py-1 rounded-btn w-full text-sm"
          />
        ) : (
          <div className="flex items-center gap-1 group/title">
            <h3 
              className="font-semibold text-foreground text-sm truncate flex-1 cursor-pointer hover:text-primary transition-colors"
              onClick={() => setEditing(true)}
              title="Click to rename"
            >
              {world.displayName}
            </h3>
            <button
              onClick={() => setEditing(true)}
              className="text-foreground-dim hover:text-primary transition-opacity flex-shrink-0"
              title="Rename"
            >
              <PencilSimple size={14} />
            </button>
          </div>
        )}

        {/* Badges row */}
        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
          <span className={`badge text-xs ${world.gamemode === 0 ? 'badge-primary' : 'badge-muted'}`}>
            <GamemodeIcon size={10} weight="fill" />
            {world.gamemode === 0 ? 'Survival' :
             world.gamemode === 1 ? 'Creative' :
             world.gamemode === 2 ? 'Adventure' : 'Spectator'}
          </span>
          
          {world.generator === 2 && (
            <span className="badge badge-muted text-xs" title="Flat World">
              <Globe size={10} /> Flat
            </span>
          )}
          {world.generator === 0 && (
            <span className="badge badge-muted text-xs" title="Old World">
              <Globe size={10} /> Old
            </span>
          )}
        </div>

        {/* Seed & Last Played row */}
        <div className="flex flex-col gap-1 mt-2 text-xs text-foreground-dim">
          <div className="flex items-center gap-1">
            <Plant size={12} />
            <span className="truncate flex-1">{world.seed || 'N/A'}</span>
            {world.seed && (
              <button onClick={copySeed} className="hover:text-primary" title="Copy seed">
                <Copy size={12} />
              </button>
            )}
          </div>
          
          {world.lastPlayed && (
            <div className="flex items-center gap-1 text-[10px] text-foreground-muted/70">
              <Clock size={12} />
              <span>{formatRelativeTime(world.lastPlayed)}</span>
            </div>
          )}
        </div>

        {/* Bottom action bar */}
        <div className="flex items-center gap-1 mt-auto pt-2 border-t border-surface-200">
          <button
            onClick={() => onOpenFolder(world.fullPath)}
            className="btn btn-ghost text-xs py-1 px-2 h-7 bg-surface-200 hover:bg-surface-300 text-foreground-dim hover:text-foreground"
            title="Open Folder"
          >
            <FolderOpen size={14} />
            Folder
          </button>
        </div>
      </div>

      {/* Status Message */}
      {message && (
        <div className={`px-3 py-2 text-xs ${
          message.type === 'success' ? 'bg-primary-muted text-primary' : 'bg-danger-muted text-danger'
        }`}>
          {message.text}
        </div>
      )}
    </div>
  )
}
