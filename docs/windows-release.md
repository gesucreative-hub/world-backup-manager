# Windows Release & Installation Guide

## Artifacts

When you run `pnpm run dist`, the following important files are generated in `dist/`:

1.  **`MINECRAFT Backup Manager-Setup-0.1.0.exe`**: This is the **Primary Installer**.
    - **Distribute this file**.
    - It runs a setup wizard (NSIS) to install the app.
2.  `win-unpacked/`: A raw folder containing the executable. Good for debugging, but _not_ for distribution.

## How to Install

1.  Double-click `MINECRAFT Backup Manager-Setup-X.X.X.exe`.
2.  Follow the wizard (Select destination -> Install).
3.  Ensure "Run MINECRAFT Backup Manager" is checked at the end.

## Default Install Location

- **Per-User (Default)**: `%LOCALAPPDATA%\Programs\MINECRAFT Backup Manager\`
- It will **NOT** ask for Admin privileges (unless you configured `perMachine: true`, which we haven't).

## Post-Install Verification

After installation, verify the following to ensure it is "properly" installed:

1.  **Start Menu**: Search for "MINECRAFT Backup Manager". The shortcut should appear.
2.  **Installed Apps**: Go to **Settings > Apps > Installed apps** in Windows. You should see "MINECRAFT Backup Manager" listed.
3.  **Desktop**: A shortcut should be present (if enabled).

## Troubleshooting

- **"A required privilege is not held..."**: This refers to symbolic links during the _build_ process. Run the build terminal as **Administrator** to fix this.
