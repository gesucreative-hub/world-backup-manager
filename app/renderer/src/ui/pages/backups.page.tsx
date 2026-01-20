import { useEffect, useState } from 'react'
import { api, ManifestData, AppSettings, WorldRef } from '../../api/bridge'
import { ArrowClockwise, ArrowCounterClockwise, Trash, Lightning, FloppyDisk, ClockCounterClockwise, Funnel, Warning, FolderOpen, ArrowsLeftRight } from '@phosphor-icons/react'

type FilterType = 'all' | 'quick' | 'full' | 'restorePoints'

interface RestoreState {
  worldFolderName: string
  displayName: string
  checkpointType: 'full' | 'quick' | 'restorePoints'
  timestamp: string
}

interface DeleteState {
  worldFolderName: string
  checkpointType: 'full' | 'quick' | 'restorePoints'
  timestamp: string
}

interface CrossRestoreState {
  sourceWorldFolderName: string
  sourceDisplayName: string
  checkpointType: 'full' | 'quick' | 'restorePoints'
  timestamp: string
}

export function BackupsPage() {
  const [manifests, setManifests] = useState<ManifestData[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterType>('all')
  const [restoreTarget, setRestoreTarget] = useState<RestoreState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteState | null>(null)
  const [crossRestoreTarget, setCrossRestoreTarget] = useState<CrossRestoreState | null>(null)
  const [availableWorlds, setAvailableWorlds] = useState<WorldRef[]>([])
  const [restoring, setRestoring] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadBackups = async () => {
    setLoading(true)
    try {
      const [data, s] = await Promise.all([
        api.backups.list(),
        api.settings.get()
      ])
      setManifests(data)
      setSettings(s)
    } catch (err) {
      console.error('Failed to load backups:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBackups()
  }, [])

  const formatTimestamp = (ts: string) => {
    const [date, time] = ts.split('_')
    return `${date} ${time.slice(0, 2)}:${time.slice(2, 4)}`
  }

  const handleRestore = async () => {
    if (!restoreTarget || !settings?.minecraftWorldsPath) return

    setRestoring(true)
    setMessage(null)

    try {
      const worldPath = `${settings.minecraftWorldsPath}\\${restoreTarget.worldFolderName}`
      const result = await api.backups.restore(
        worldPath,
        restoreTarget.worldFolderName,
        restoreTarget.displayName,
        restoreTarget.checkpointType,
        restoreTarget.timestamp
      )

      if (result.success) {
        setMessage({ type: 'success', text: `Restored! Restore-point: ${result.restorePointTimestamp}` })
        loadBackups()
      } else {
        setMessage({ type: 'error', text: result.error || 'Restore failed' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Restore failed' })
    } finally {
      setRestoring(false)
      setRestoreTarget(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return

    setDeleting(true)
    setMessage(null)

    try {
      const result = await api.backups.delete(
        deleteTarget.worldFolderName,
        deleteTarget.checkpointType,
        deleteTarget.timestamp
      )

      if (result.success) {
        setMessage({ type: 'success', text: 'Backup deleted' })
        loadBackups()
      } else {
        setMessage({ type: 'error', text: result.error || 'Delete failed' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Delete failed' })
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  const openWorldPicker = async (source: CrossRestoreState) => {
    setCrossRestoreTarget(source)
    try {
      const worlds = await api.worlds.scan()
      setAvailableWorlds(worlds)
    } catch {
      setMessage({ type: 'error', text: 'Failed to load worlds' })
    }
  }

  const handleCrossRestore = async (targetWorld: WorldRef) => {
    if (!crossRestoreTarget) return

    setRestoring(true)
    setMessage(null)

    try {
      const result = await api.backups.restoreToWorld(
        crossRestoreTarget.sourceWorldFolderName,
        crossRestoreTarget.checkpointType,
        crossRestoreTarget.timestamp,
        targetWorld.folderName,
        targetWorld.displayName
      )

      if (result.success) {
        let msg = `Restored to "${targetWorld.displayName}"!`
        if (result.seedMismatch) {
          msg += ` ⚠️ Seed mismatch: source=${result.sourceSeed}, target=${result.targetSeed}`
        }
        setMessage({ type: 'success', text: msg })
        loadBackups()
      } else {
        setMessage({ type: 'error', text: result.error || 'Restore failed' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Restore failed' })
    } finally {
      setRestoring(false)
      setCrossRestoreTarget(null)
    }
  }

  // Filter manifests based on selected filter
  const getFilteredManifests = () => {
    return manifests.filter(m => {
      if (filter === 'all') {
        return m.backups.quick.length > 0 || m.backups.full.length > 0 || m.backups.restorePoints.length > 0
      }
      if (filter === 'quick') return m.backups.quick.length > 0
      if (filter === 'full') return m.backups.full.length > 0
      if (filter === 'restorePoints') return m.backups.restorePoints.length > 0
      return true
    })
  }

  const filteredManifests = getFilteredManifests()

  const renderBackupItem = (
    manifest: ManifestData,
    checkpointType: 'full' | 'quick' | 'restorePoints',
    ts: string
  ) => (
    <div key={ts} className="flex items-center justify-between bg-canvas rounded-btn px-3 py-2">
      <span className="text-sm text-foreground-muted">{formatTimestamp(ts)}</span>
      <div className="flex gap-2">
        <button
          onClick={() => setRestoreTarget({
            worldFolderName: manifest.worldFolderName,
            displayName: manifest.lastKnownName,
            checkpointType,
            timestamp: ts
          })}
          className="btn btn-danger text-xs py-1"
        >
          <ArrowCounterClockwise size={14} />
          Restore
        </button>
        {checkpointType === 'quick' && (
          <button
            onClick={() => openWorldPicker({
              sourceWorldFolderName: manifest.worldFolderName,
              sourceDisplayName: manifest.lastKnownName,
              checkpointType,
              timestamp: ts
            })}
            className="btn btn-ghost text-xs py-1"
            title="Restore to different world"
          >
            <ArrowsLeftRight size={14} />
            To...
          </button>
        )}
        <button
          onClick={() => setDeleteTarget({
            worldFolderName: manifest.worldFolderName,
            checkpointType,
            timestamp: ts
          })}
          className="btn btn-icon btn-ghost text-foreground-dim hover:text-danger p-1"
          title="Delete backup"
        >
          <Trash size={14} />
        </button>
        <button
          onClick={() => api.backups.openFolder(manifest.worldFolderName, checkpointType, ts)}
          className="btn btn-icon btn-ghost text-foreground-dim hover:text-primary p-1"
          title="Open folder"
        >
          <FolderOpen size={14} />
        </button>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="p-6 h-full overflow-auto">
        <h1 className="text-2xl font-bold mb-4">Backups</h1>
        <p className="text-foreground-muted">Loading...</p>
      </div>
    )
  }

  const totalBackups = manifests.reduce((sum, m) => 
    sum + m.backups.quick.length + m.backups.full.length + m.backups.restorePoints.length, 0
  )

  if (totalBackups === 0) {
    return (
      <div className="p-6 h-full overflow-auto">
        <h1 className="text-2xl font-bold mb-6">Backups</h1>
        <div className="card p-8 text-center">
          <div className="text-4xl mb-4">💾</div>
          <h2 className="text-lg font-semibold mb-2">No Backups Yet</h2>
          <p className="text-foreground-muted text-sm">
            Create some from the Worlds page!
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Backups</h1>
          <p className="text-sm text-foreground-muted mt-1">
            {totalBackups} backup{totalBackups !== 1 ? 's' : ''} total
          </p>
        </div>
        <button onClick={loadBackups} className="btn btn-ghost">
          <ArrowClockwise size={18} />
          Refresh
        </button>
      </div>

      {/* Filter Buttons */}
      <div className="flex items-center gap-2 mb-4">
        <Funnel size={16} className="text-foreground-dim" />
        <button
          onClick={() => setFilter('all')}
          className={`btn text-xs py-1 ${filter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('quick')}
          className={`btn text-xs py-1 ${filter === 'quick' ? 'btn-primary' : 'btn-ghost'}`}
        >
          <Lightning size={14} />
          Quick
        </button>
        <button
          onClick={() => setFilter('full')}
          className={`btn text-xs py-1 ${filter === 'full' ? 'btn-primary' : 'btn-ghost'}`}
        >
          <FloppyDisk size={14} />
          Full
        </button>
        <button
          onClick={() => setFilter('restorePoints')}
          className={`btn text-xs py-1 ${filter === 'restorePoints' ? 'btn-primary' : 'btn-ghost'}`}
        >
          <ClockCounterClockwise size={14} />
          Restore Points
        </button>
      </div>

      {message && (
        <div className={`mb-4 text-sm px-4 py-3 rounded-btn ${
          message.type === 'success' ? 'bg-primary-muted text-primary' : 'bg-danger-muted text-danger'
        }`}>
          {message.text}
        </div>
      )}

      {filteredManifests.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="text-foreground-muted text-sm">No backups match this filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredManifests.map((manifest) => (
            <div key={manifest.worldFolderName} className="card p-4">
              <div className="mb-3">
                <h2 className="font-semibold">{manifest.lastKnownName}</h2>
                <p className="text-xs text-foreground-dim">{manifest.worldFolderName}</p>
              </div>

              {(filter === 'all' || filter === 'quick') && manifest.backups.quick.length > 0 && (
                <div className="mb-3">
                  <h3 className="text-xs font-medium text-foreground-muted mb-2 flex items-center gap-1">
                    <Lightning size={12} /> Quick ({manifest.backups.quick.length})
                  </h3>
                  <div className="space-y-1">
                    {manifest.backups.quick.slice().reverse().map((ts) =>
                      renderBackupItem(manifest, 'quick', ts)
                    )}
                  </div>
                </div>
              )}

              {(filter === 'all' || filter === 'full') && manifest.backups.full.length > 0 && (
                <div className="mb-3">
                  <h3 className="text-xs font-medium text-foreground-muted mb-2 flex items-center gap-1">
                    <FloppyDisk size={12} /> Full ({manifest.backups.full.length})
                  </h3>
                  <div className="space-y-1">
                    {manifest.backups.full.slice().reverse().map((ts) =>
                      renderBackupItem(manifest, 'full', ts)
                    )}
                  </div>
                </div>
              )}

              {(filter === 'all' || filter === 'restorePoints') && manifest.backups.restorePoints.length > 0 && (
                <div>
                  <h3 className="text-xs font-medium text-foreground-muted mb-2 flex items-center gap-1">
                    <ClockCounterClockwise size={12} /> Restore Points ({manifest.backups.restorePoints.length})
                  </h3>
                  <div className="space-y-1">
                    {manifest.backups.restorePoints.slice().reverse().map((ts) =>
                      renderBackupItem(manifest, 'restorePoints', ts)
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Restore Confirmation Dialog */}
      {restoreTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="card p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-danger mb-4">Confirm Restore</h2>
            <p className="text-foreground-muted mb-2 text-sm">
              This will overwrite the current world state.
            </p>
            <div className="bg-canvas rounded-btn p-3 mb-4 text-sm">
              <p><span className="text-foreground-dim">World:</span> {restoreTarget.displayName}</p>
              <p><span className="text-foreground-dim">Checkpoint:</span> {formatTimestamp(restoreTarget.timestamp)}</p>
            </div>
            <p className="text-yellow-500 text-xs mb-4">
              A restore-point will be created automatically.
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setRestoreTarget(null)} disabled={restoring} className="btn btn-ghost">
                Cancel
              </button>
              <button onClick={handleRestore} disabled={restoring} className="btn btn-danger">
                {restoring ? 'Restoring...' : 'Restore'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="card p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-2 text-danger mb-4">
              <Warning size={24} weight="fill" />
              <h2 className="text-xl font-bold">Delete Backup</h2>
            </div>
            <p className="text-foreground-muted mb-4 text-sm">
              Permanently delete this backup?
            </p>
            <div className="bg-canvas rounded-btn p-3 mb-4 text-sm">
              <p><span className="text-foreground-dim">Timestamp:</span> {formatTimestamp(deleteTarget.timestamp)}</p>
              <p><span className="text-foreground-dim">Type:</span> {
                deleteTarget.checkpointType === 'restorePoints' ? 'Restore Point' : 
                deleteTarget.checkpointType.charAt(0).toUpperCase() + deleteTarget.checkpointType.slice(1)
              }</p>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteTarget(null)} disabled={deleting} className="btn btn-ghost">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting} className="btn btn-danger">
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* World Picker Modal for Cross-Restore */}
      {crossRestoreTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="card p-6 max-w-lg w-full mx-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <ArrowsLeftRight size={24} className="text-primary" />
              <div>
                <h2 className="text-xl font-bold">Restore To...</h2>
                <p className="text-sm text-foreground-dim">
                  From: {crossRestoreTarget.sourceDisplayName}
                </p>
              </div>
            </div>
            
            <p className="text-foreground-muted mb-4 text-sm">
              Select a world to restore this backup into. The target world's name will be preserved.
            </p>

            <div className="flex-1 overflow-auto space-y-2 mb-4">
              {availableWorlds.map(world => (
                <button
                  key={world.folderName}
                  onClick={() => handleCrossRestore(world)}
                  disabled={restoring}
                  className="w-full flex items-center gap-3 p-3 bg-canvas rounded-btn hover:bg-surface-200 transition-colors text-left"
                >
                  {world.iconData ? (
                    <img src={world.iconData} alt="" className="w-10 h-10 rounded object-cover" />
                  ) : (
                    <div className="w-10 h-10 bg-surface-100 rounded flex items-center justify-center text-lg">🌍</div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{world.displayName}</p>
                    <p className="text-xs text-foreground-dim truncate">Seed: {world.seed || 'N/A'}</p>
                  </div>
                  {world.folderName === crossRestoreTarget.sourceWorldFolderName && (
                    <span className="badge badge-primary text-xs">Source</span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setCrossRestoreTarget(null)} 
                disabled={restoring} 
                className="btn btn-ghost"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
