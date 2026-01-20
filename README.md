# 🎮 Minecraft Backup Manager

A modern desktop application for managing Minecraft Bedrock Edition world backups. Built with Electron, React, and TypeScript.

![Version](https://img.shields.io/badge/version-0.1.0-blue)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- **World Detection** - Automatically scans and displays all Minecraft Bedrock worlds
- **Quick Checkpoints** - Save only `level.dat` files for fast, lightweight backups
- **Full Backups** - Complete world folder backup with compression
- **Restore Points** - Automatic snapshots before restoring, so you never lose progress
- **Cross-World Restore** - Restore backups to different worlds with seed mismatch warnings
- **World Metadata** - Displays gamemode, seed, hardcore status, last played time, and generator type
- **Auto-Updates** - Seamlessly update to the latest version via GitHub Releases

## 📥 Installation

1. Download the latest `MINECRAFT Backup Manager-Setup-x.x.x.exe` from [Releases](https://github.com/gesucreative-hub/world-backup-manager/releases)
2. Run the installer
3. Launch from Start Menu or Desktop

## 🚀 Getting Started

1. **Configure Paths** - Go to Settings and set:
   - **Minecraft Worlds Path**: Usually `C:\Users\<You>\AppData\Local\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang\minecraftWorlds`
   - **Backup Folder**: Any folder where you want backups stored

2. **View Worlds** - The Worlds tab shows all detected worlds with thumbnails, gamemode, and seed

3. **Create Backups**:
   - **Quick Checkpoint**: Fast backup of `level.dat` only (hover over world card)
   - **Full Backup**: Complete world folder backup

4. **Restore** - Go to Backups tab, find your backup, click Restore

## 🛠️ Development

### Prerequisites

- Node.js 18+
- pnpm

### Setup

```bash
# Install dependencies
pnpm install

# Run in development mode
pnpm run dev

# Build for production
pnpm run dist
```

### Project Structure

```
app/
├── electron/
│   ├── main/           # Main process (Node.js)
│   │   ├── ipc/        # IPC handlers
│   │   └── services/   # Business logic
│   └── preload/        # Preload scripts
└── renderer/
    └── src/
        ├── api/        # Bridge to Electron
        └── ui/         # React components
```

## 📝 License

MIT License - See [LICENSE](LICENSE) for details.

## 🙏 Credits

Built by [Gesu Creative Lab](https://github.com/gesucreative-hub)
