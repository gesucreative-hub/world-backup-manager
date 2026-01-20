# Minecraft Bedrock Hardcore Checkpoint Manager (Desktop)

This document is the **source of truth** for agents implementing the project: scope, repository structure, backup schema, safety guardrails, and phased delivery criteria.

---

## 0) Product Goal

A desktop app for **Minecraft Bedrock** players running “Hardcore-style” worlds (self-imposed rules) to:

1. Select and open the `minecraftWorlds` folder (file system picker + open-in-explorer).
2. **Backup worlds**: create snapshots (full copy) and checkpoints (quick copy).
3. **World management**: rename worlds, copy seed, show world preview by reading `world_icon.jpeg`.
4. **Undo death / restore last state**: recover from accidental death by copying:
   - `level.dat`
   - `level.dat_old`  
   from a backup/checkpoint into a target world directory.

**Primary UI style**: side-dashboard layout; muted black + neon green accent.

---

## 1) Non-Goals (to prevent scope creep)

- No Minecraft mod/add-on development.
- No editing of LevelDB contents (`db/`), chunks, or entities.
- No cloud sync, accounts, or authentication.
- No Java Edition support.
- No world content editors (only backup/restore and basic metadata operations).

---

## 2) Target Platforms

**MVP: Windows (Minecraft Bedrock UWP / Microsoft Store).**

Constraints:
- Must always support **manual folder picking** (world location can vary).
- A default path hint is allowed, but never hardcode it as the only option.

Post-MVP (optional): Android via folder access, Steam Deck/Linux.

---

## 3) Agreed MVP Stack

**Electron + React + TypeScript + Tailwind + Vite**

Architecture principles:
- UI in **renderer** (React).
- File operations in **main** process (Node).
- Communication via **IPC** exposed through a hardened **preload** API:
  - `contextIsolation: true`
  - `nodeIntegration: false`
- Renderer never accesses `fs` directly.

---

## 4) Repository Structure (recommended)

Separate domain logic, infrastructure/services, and UI.

```
minecraft-world-management/
  README.md
  PROJECT_SPEC.md
  CHANGELOG.md
  LICENSE
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml                # optional (if multi-package)
  .editorconfig
  .gitignore

  docs/
    backups-schema.md
    decisions.md                     # lightweight ADRs
    test-plan.md
    ux-style.md

  scripts/
    dev-reset-fixtures.ps1           # optional Windows helper
    zip-release.ps1                  # optional release helper

  fixtures/
    sample-worlds/                   # dummy worlds for safe testing
    expected-metadata/               # JSON snapshots for regression checks

  app/
    electron/
      main/
        index.ts                     # app lifecycle + BrowserWindow
        ipc/
          worlds.ipc.ts              # register handlers
          backups.ipc.ts
          settings.ipc.ts
        services/
          fs/
            path.service.ts          # validate + open folder
            copy.service.ts          # file/folder copy with progress
            hash.service.ts          # optional integrity hashing
          worlds/
            world-scan.service.ts    # scan minecraftWorlds, build metadata
            world-metadata.service.ts# read name/icon/seed
          backups/
            backup.service.ts        # create backups/checkpoints
            restore.service.ts       # restore level.dat + level.dat_old
          settings/
            settings.service.ts      # last used paths, user prefs
        domain/
          models.ts                  # types: WorldRef, BackupRef, etc.
          errors.ts
        utils/
          log.ts                     # logging wrapper

      preload/
        index.ts                     # expose safe API to renderer

    renderer/
      index.html
      src/
        main.tsx
        app.tsx
        styles/
          tailwind.css
        ui/
          layout/
            sidebar.tsx
            topbar.tsx
          components/
            world-card.tsx
            world-detail-drawer.tsx
            progress-dialog.tsx
            confirm-dialog.tsx
            toast.tsx
          pages/
            worlds.page.tsx
            backups.page.tsx
            settings.page.tsx
        state/
          store.ts                   # small state management (e.g., Zustand)
        api/
          bridge.ts                  # typed wrapper for preload API
        theme/
          tokens.ts                  # muted black + neon green tokens
        utils/
          format.ts

  build/
    icons/
    installers/
```

---

## 5) Backup Folder Schema (must remain consistent)

Backups are stored under a user-selected root folder (recommended default: `Documents/MWMB Backups`).

### 5.1 Directory Layout

```
<BACKUP_ROOT>/
  mwmb/
    backups/
      <worldFolderName>/                 # world folder name (ID)
        manifest.json                    # index + compact metadata
        full/
          <yyyy-mm-dd_HHMMSS>/           # full snapshot timestamp
            world/                       # complete copy of the world folder
            meta.json
        quick/
          <yyyy-mm-dd_HHMMSS>/           # checkpoint timestamp
            level.dat
            level.dat_old
            meta.json
        restore-points/                  # auto pre-restore snapshots
          <yyyy-mm-dd_HHMMSS>/
            level.dat
            level.dat_old
            meta.json

    logs/
      app.log
      ops.log

    cache/
      icons/
        <worldFolderName>.jpeg           # optional cached preview
```

### 5.2 Required JSON Files

**manifest.json** (per world):
```json
{
  "schemaVersion": 1,
  "worldFolderName": "abc123...",
  "lastKnownName": "My Hardcore World",
  "lastKnownSeed": "123456789",
  "lastSeenAt": "2026-01-19T00:00:00.000Z",
  "backups": {
    "full": ["2026-01-19_120501"],
    "quick": ["2026-01-19_120800"],
    "restorePoints": ["2026-01-19_121000"]
  }
}
```

**meta.json** (per snapshot):
```json
{
  "createdAt": "2026-01-19T12:05:01.000Z",
  "type": "full|quick|restorePoint",
  "sourceWorldPath": "C:\\\\...\\\\minecraftWorlds\\\\abc123...",
  "sourceWorldFolderName": "abc123...",
  "sourceLevelDatSize": 123456,
  "notes": "optional",
  "appVersion": "0.1.0"
}
```

### 5.3 Operational Rules

- **Full backup** copies the entire world directory, including `db/`.
- **Quick checkpoint** copies only `level.dat` and `level.dat_old`.
- Restore (“undo death”) should default to the **latest quick checkpoint**, with user override.
- Every restore must create an automatic **restore-point** (pre-restore snapshot) before overwriting files.

---

## 6) Safe File Operations (guardrails)

1. Strongly recommend user closes Minecraft during backup/restore (file lock risk).
2. Every overwrite action requires confirmation:
   - world name/ID
   - checkpoint timestamp
   - explicit list of files to overwrite
3. Always create a **pre-restore snapshot** before restore operations.
4. “Atomic-ish” approach:
   - Copy to a temp directory first (for full backups).
   - Rename/move into final timestamp directory after successful completion.
5. Logging:
   - record all operations to `ops.log` (backup created, restore executed, rename performed).
   - record exceptions and diagnostics to `app.log`.

---

## 7) World Discovery & Metadata Rules

The app scans the selected `minecraftWorlds/` folder and treats each subfolder as a “world candidate”.

Per world:
- Load `world_icon.jpeg` if present for preview.
- Read `levelname.txt` for a fast name.
- Seed:
  - MVP: seed may display as **Unavailable** until NBT parsing is implemented.
  - Must never crash if parsing fails.

Rename rules:
- MVP: update `levelname.txt`.
- If NBT write is implemented later, also update the name field in `level.dat`.
- Renaming must create a restore-point first (safety).

---

## 8) `level.dat` / NBT Implementation Notes

Minimum objectives:
- Read world seed from `level.dat`.
- (Optional) read world name from `level.dat`.
- (Optional) write world name into `level.dat`.

Important: Bedrock `level.dat` uses an NBT variant (little-endian with a file header). Agents must use a proven library or implement a minimal robust parser.

---

## 9) UX Guidelines (compact)

- Layout: left sidebar + main world list + optional right-side details drawer.
- World card:
  - Icon (thumbnail)
  - World name
  - Seed + copy button (when available)
  - Actions: Full Backup, Quick Checkpoint, Restore, Open Folder
- Status:
  - visible progress for long file operations
  - toast notifications for success/failure
- Theme tokens:
  - muted black surfaces
  - neon green for primary actions and focus rings
  - clear “danger” state for overwrite/restore

---

## 10) Phased Delivery (Guided Phased Development)

**Principle:** each phase must produce a runnable app. Agents must include a “How to Test” checklist per phase.

### Phase 0 — Repo Bootstrap & App Skeleton
**Deliverables**
- Electron + Vite + React + TS + Tailwind running
- Sidebar layout + placeholder pages: Worlds / Backups / Settings
- Minimal IPC bridge (e.g., `ping()`)

**Definition of Done**
- `pnpm dev` launches the app without errors
- renderer has no direct FS access (preload API only)

### Phase 1 — Path Selection & World Scan MVP
**Deliverables**
- Settings page: folder picker for `minecraftWorlds` + persistence
- World scanning and list rendering
- Icon preview from `world_icon.jpeg`
- Name from `levelname.txt`
- “Open Folder” action

**DoD**
- Selected folder persists (settings stored in userData)
- World list is stable and refreshes correctly
- Open folder works via main process

### Phase 2 — Backup Engine (Full + Quick)
**Deliverables**
- Settings for `BACKUP_ROOT`
- Full backup (copy entire world folder)
- Quick checkpoint (copy `level.dat` + `level.dat_old`)
- Write `manifest.json` and `meta.json`

**DoD**
- Backup schema matches this spec exactly
- Progress UI exists for large copies
- Operations are logged

### Phase 3 — Restore “Undo Death” (`level.dat` swap)
**Deliverables**
- Restore from selected quick checkpoint
- Auto-create restore-point before overwrite

**DoD**
- Restore changes target files as expected
- Confirmation before overwrite
- Handles missing files and file locks cleanly

### Phase 4 — Seed Read + Copy Button
**Deliverables**
- Parse `level.dat` to extract seed
- Copy-to-clipboard from UI

**DoD**
- On parse failure: UI stays stable, seed shows Unavailable
- At least one fixture world used for regression checks

### Phase 5 — Rename World (safe)
**Deliverables**
- UI rename flow
- Update `levelname.txt`
- Optional: update name field in `level.dat`
- Auto restore-point before rename

**DoD**
- Rename persists and is reflected on rescan
- Restore-point allows manual rollback

### Phase 6 — Polish & Packaging (MVP release)
**Deliverables**
- Search/sort worlds
- Better progress reporting
- Windows packaging
- Complete docs + screenshots

**DoD**
- Build artifacts/installer can be produced
- `docs/test-plan.md` is comprehensive

---

## 11) Engineering Conventions

- TypeScript `strict: true`.
- Central error handling: domain errors mapped to user-friendly UI messages.
- Keep UI side-effect free; route all I/O via main process services.
- Avoid blocking the main thread for large copy operations: use async patterns + progress events.

---

## 12) Minimum Testing Strategy

- Use `fixtures/sample-worlds/` to test without touching real Minecraft worlds.
- Maintain a manual test checklist in `docs/test-plan.md`.
- Smoke test sequence: scan → quick checkpoint → restore → rescan.

---

## 13) Required Agent Output Per Iteration

After each phase (or meaningful milestone), the agent must output:

1. Summary of changes
2. Explicit list of files changed/added
3. How to run (`pnpm dev`, etc.)
4. Manual test steps
5. Known risks/edge cases not handled yet
6. Next phase recommendation

If Git is in use, the agent should also propose the commit message (phase-based, e.g., `feat: phase2 backup engine`).

---

**End of spec.**
