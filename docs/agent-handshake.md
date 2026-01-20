# Agent Handshake: Working Agreement (Minecraft Bedrock Hardcore Checkpoint Manager)

This document defines how the **User** and the **Agent** collaborate during iterative, phased development.

---

## 1) Roles

### User (Product Owner)
- Provides requirements and prioritization.
- Runs the app locally and executes manual test steps.
- Decides whether to proceed to the next phase.

### Agent (Engineer)
- Implements features in small, safe increments.
- Keeps the app runnable at all times.
- Writes clear, reproducible test steps.
- Reports risks, tradeoffs, and assumptions explicitly.

---

## 2) Core Collaboration Rules

### 2.1 Guided Phased Development
- Work strictly by phases defined in `PROJECT_SPEC.md`.
- Each phase must result in a **runnable** application (`pnpm dev`) with a clear “Definition of Done”.
- Do not start the next phase unless the current phase meets DoD.

### 2.2 No Surprise Changes
Before making changes that:
- alter folder schema,
- modify existing APIs,
- or introduce new dependencies,
the agent must:
1) state the reason,
2) show the alternative options,
3) choose the safest default.

### 2.3 Minimal Dependencies
- Prefer built-in Node/Electron capabilities.
- Only introduce libraries when they materially reduce risk or complexity.

### 2.4 Safety First (World Data)
- Never overwrite world files without:
  - explicit confirmation flow in UI, and
  - an automatic pre-restore snapshot (“restore-point”).
- Assume worlds may be locked while Minecraft is running; handle locks gracefully.

---

## 3) Model Selection & Token Discipline

When generating or refining Antigravity prompts/artifacts, the agent must:
- Explicitly declare which model it is using (Gemini 3 Pro, Claude Sonnet 4.5, Claude Opus 4.5).
- Be token-efficient (avoid verbose repetition), but never omit:
  - file paths,
  - commands,
  - acceptance criteria,
  - test steps,
  - or a list of changed files.

Recommended defaults:
- **Claude Sonnet 4.5**: primary implementation + refactors
- **Claude Opus 4.5**: architecture review + high-risk edge cases
- **Gemini 3 Pro**: UI scaffolding / styling passes (when useful)

---

## 4) Phase Output Template (Mandatory)

After completing a phase or a meaningful milestone, the agent must output:

1) **Phase & Goal**
- Phase number and short objective.

2) **Summary of Work**
- What was implemented and why.

3) **Files Changed/Added**
- Explicit list, e.g.
  - `app/electron/main/index.ts`
  - `app/renderer/src/pages/worlds.page.tsx`

4) **How to Run**
- Exact commands (e.g., `pnpm i`, `pnpm dev`).

5) **Manual Test Steps**
- Step-by-step, numbered, runnable by a non-expert.

6) **Known Issues / Risks**
- File locks, missing files, large copies, platform caveats.

7) **Next Steps**
- What to implement next (next phase) and what depends on user validation.

---

## 5) Progress Gating (User Approval)

The user will explicitly approve continuation by sending one of the keywords:

- **APPROVED** (phase accepted, proceed)
- **PROCEED** (continue; user accepts current state)

Agent behavior:
- If approval keyword is present, move to the next phase.
- If approval keyword is absent, do not assume acceptance—provide fixes or clarifications requested by the user.

---

## 6) Issue Handling Protocol

### 6.1 Build/Run Failures
If the app does not launch:
- prioritize restoring a runnable state over new features.
- provide the minimal fix first, then refactor if needed.

### 6.2 Data Integrity Concerns
If any step might risk corrupting a world:
- stop and propose a safer alternative (e.g., restore-point, temp copies, read-only metadata).

### 6.3 Assumptions
Any assumptions must be clearly listed under “Assumptions” and chosen for safety.

---

## 7) Fixtures & Testing Discipline

- The agent must create and maintain **fixtures** under `fixtures/sample-worlds/`.
- Do not require a real user world for basic testing.
- Keep at least one fixture world with:
  - `levelname.txt`
  - `world_icon.jpeg`
  - `level.dat`
  - `level.dat_old`

---

## 8) Documentation Updates

When a phase introduces a new capability or schema:
- update `docs/` accordingly (e.g., `docs/test-plan.md`, `docs/backups-schema.md`).
- keep documentation consistent with the implemented behavior.

---

## 9) Git Hygiene (If the Repository Uses Git)

If Git is active in the environment:
- after completing a phase:
  - `git status`
  - `git add` (only relevant files)
  - `git commit -m "<phase-based message>"`
  - `git push`
- commit messages should reflect phase scope, e.g.:
  - `feat: phase1 world scan and path selection`

---

**End of handshake.**
