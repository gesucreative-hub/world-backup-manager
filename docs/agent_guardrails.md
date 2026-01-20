# GUARDRAILS (Agent Operating Rules)
Minecraft Bedrock Hardcore Checkpoint Manager — guardrails to reduce prompt size, prevent scope creep, and keep iterations efficient.

> This file is intended to be referenced by Agents to avoid repeating instructions in prompts.

---

## 0) Golden Rule
**Keep the app runnable at all times** (`pnpm dev` must work). If something breaks, fix run/build first before adding features.

---

## 1) Scope Guardrails
### In-Scope
- Select/open `minecraftWorlds` folder.
- Scan worlds (subfolders), show name + icon preview.
- Backups:
  - Full snapshot (copy entire world folder).
  - Quick checkpoint (copy `level.dat` + `level.dat_old`).
- Restore (“undo death”) by copying `level.dat` and `level.dat_old` from checkpoint to target world.
- Rename world (safe), copy seed (once NBT parsing exists).

### Out-of-Scope (Hard No)
- Editing `db/` LevelDB data, chunks, or entities.
- Cloud sync, accounts, telemetry, analytics.
- Minecraft Java Edition support.
- Any “world editor” features beyond rename/seed read + backup/restore.

---

## 2) Architecture Guardrails (Electron Security)
### Renderer Restrictions
- Renderer **must not** access `fs`, `path`, or any Node APIs.
- `nodeIntegration: false` and `contextIsolation: true` are mandatory.

### Preload + IPC
- All filesystem actions must be implemented in **main process services** and exposed via:
  - preload `window.api.*` (typed)
  - IPC handlers in `app/electron/main/ipc/*`
- IPC must validate inputs (paths, ids) and return safe errors.

### Typed Contracts
- Define shared types in `app/electron/main/domain/models.ts` (or equivalent).
- Renderer uses a typed bridge wrapper (e.g., `app/renderer/src/api/bridge.ts`).

---

## 3) Data Safety Guardrails (World Integrity)
### Overwrite Protection
No operation may overwrite world files unless ALL are true:
1) user sees a confirmation dialog with:
   - target world name/id
   - source checkpoint timestamp
   - explicit list of files to overwrite
2) a **pre-restore snapshot** (restore-point) is created first
3) operations are logged to `ops.log`

### Restore Mechanics
- Restore (undo death) is **only**:
  - copy `level.dat` + `level.dat_old` from chosen checkpoint → target world
- Do not modify any other files during restore unless explicitly required for safety (e.g., temp files).

### File Lock Handling
- Assume Minecraft may lock files.
- On copy/restore failure, return a clean actionable error message:
  - suggest closing Minecraft and retrying
  - do not crash the app

---

## 4) Backup Schema Guardrails (Immutable Contract)
- Backup folder layout and JSON schema must match `PROJECT_SPEC.md`.
- Do **not** change:
  - root `mwmb/` layout
  - per-world `manifest.json`
  - per-snapshot `meta.json`
  unless a migration plan is written first (ADR + code migration).

### Required Behaviors
- Full backup: copy entire world directory including `db/`.
- Quick checkpoint: copy only `level.dat` and `level.dat_old`.
- Every restore: automatically create `restore-points/<timestamp>/` with `level.dat` + `level.dat_old`.

---

## 5) Performance Guardrails
- Avoid blocking the Electron main thread for large copies:
  - use async copy strategy
  - send progress events
- Provide basic progress UI for full backups (worlds can be large).

---

## 6) Dependency Guardrails
- Keep dependencies minimal.
- Adding a dependency requires:
  - justification (risk reduction / substantial simplification)
  - confirmation that it does not break Electron security posture
- Prefer Node standard library for FS operations.
- For NBT parsing:
  - prefer a proven library OR a minimal, well-tested parser
  - must fail safely (seed “Unavailable” is acceptable)

---

## 7) Settings & Persistence Guardrails
- Store settings in `app.getPath("userData")` (local JSON):
  - selected `minecraftWorlds` path
  - selected `backupRoot`
  - UI prefs (optional)
- Never write user settings into repo files.

---

## 8) Fixtures & Testing Guardrails
- Do not require real user worlds for basic testing.
- Maintain fixtures under `fixtures/sample-worlds/` with at least one world containing:
  - `levelname.txt`
  - `world_icon.jpeg` (can be small dummy)
  - `level.dat`
  - `level.dat_old`
- Add a minimal manual test checklist per phase.

---

## 9) Logging Guardrails
- Write operational events to:
  - `mwmb/logs/ops.log` (backup/restore/rename events)
  - `mwmb/logs/app.log` (exceptions/diagnostics)
- Log records must include:
  - timestamp
  - operation type
  - world folder id
  - checkpoint id (if applicable)
  - success/failure + message

---

## 10) UI Guardrails (Theme & UX)
- Style: side-dashboard layout.
- Theme:
  - muted black background/surfaces
  - neon green as primary accent (use sparingly)
- “Danger” actions (restore/overwrite) must be visually distinct and require confirmation.
- UI must stay responsive during copies (no frozen renderer).

---

## 11) Iteration Output Contract (Token Efficient)
After each phase or meaningful milestone, the Agent must output:

1) **Phase & Goal**
2) **Summary of Changes** (3–8 bullets)
3) **Files Changed/Added** (explicit list)
4) **How to Run** (exact commands)
5) **Manual Test Steps** (numbered)
6) **Known Risks / Edge Cases**
7) **Next Step Recommendation**

Do not write long essays; keep output compact but complete.

---

## 12) Git Hygiene (If Repo Uses Git)
When a phase completes:
- `git status`
- `git add` only relevant files
- `git commit -m "feat: phaseX <short>"` (or `fix:`)
- `git push`

---

## 13) Definition of Done (Global)
A change is “done” only if:
- app runs (`pnpm dev`)
- manual test steps are provided and credible
- errors are handled safely (no crashes)
- guardrails above are not violated

---

**End of guardrails.**
