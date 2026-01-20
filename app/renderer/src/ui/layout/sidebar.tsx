import { NavLink } from 'react-router-dom'
import { Globe, FloppyDisk, GearSix } from '@phosphor-icons/react'
import AppLogo from '../../assets/logos/minecraft-world-manager.ico'

const navItems = [
  { path: '/worlds', label: 'Worlds', icon: Globe },
  { path: '/backups', label: 'Backups', icon: FloppyDisk },
  { path: '/settings', label: 'Settings', icon: GearSix }
]

export function Sidebar() {
  return (
    <aside className="w-56 bg-surface flex flex-col">
      {/* App Title */}
      <div className="p-5 flex items-center gap-3">
        <img src={AppLogo} alt="MWM Logo" className="w-10 h-10 object-contain drop-shadow-md" />
        <div>
          <h1 className="text-xl font-bold text-primary font-pixel leading-none">MINECRAFT</h1>
          <p className="text-[10px] text-foreground-dim uppercase tracking-wider font-semibold">Backup Manager</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive
                  ? 'nav-item nav-item-active'
                  : 'nav-item'
              }
            >
              <Icon size={20} weight="fill" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4">
        <p className="text-xs text-foreground-dim text-center">v0.1.0</p>
      </div>
    </aside>
  )
}
