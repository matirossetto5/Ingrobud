import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Users, FileText, Wallet, TrendingUp, Settings, LogOut, Download, WifiOff } from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { cn } from '@/lib/utils'
import icon from '@/assets/brand/icon-dark.png'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/presupuestos', label: 'Presupuestos', icon: FileText },
  { to: '/cobros', label: 'Cobros', icon: Wallet },
  { to: '/indices', label: 'Índices CAC', shortLabel: 'Índices', icon: TrendingUp },
  { to: '/configuracion', label: 'Configuración', shortLabel: 'Config.', icon: Settings },
]

export function AppShell() {
  const logout = useAuthStore((s) => s.logout)
  const { canInstall, promptInstall } = useInstallPrompt()
  const online = useOnlineStatus()

  return (
    <div className="flex min-h-screen bg-muted">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-background p-4 sm:flex">
        <div className="mb-6 flex items-center gap-2 px-2">
          <img src={icon} alt="" className="h-8 w-8 rounded-md" />
          <span className="text-base font-semibold">Ingroma</span>
        </div>
        <nav className="flex min-w-0 flex-1 flex-col gap-1">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                  isActive && 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        {canInstall && (
          <button
            onClick={() => promptInstall()}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Download className="h-4 w-4" />
            Instalar app
          </button>
        )}
        <button
          onClick={() => logout()}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-background px-4 py-3 sm:hidden">
          <div className="flex items-center gap-2">
            <img src={icon} alt="" className="h-7 w-7 rounded-md" />
            <span className="font-semibold">Ingroma</span>
          </div>
          <div className="flex items-center gap-3">
            {canInstall && (
              <button onClick={() => promptInstall()} aria-label="Instalar app">
                <Download className="h-5 w-5" />
              </button>
            )}
            <button onClick={() => logout()} aria-label="Cerrar sesión">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        {!online && (
          <div className="flex items-center justify-center gap-2 bg-muted px-4 py-1.5 text-xs text-muted-foreground">
            <WifiOff className="h-3.5 w-3.5" />
            Sin conexión — mostrando los últimos datos disponibles.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8">
          <Outlet />
        </main>

        <nav className="flex items-center justify-around border-t border-border bg-background py-2 sm:hidden">
          {navItems.map(({ to, label, shortLabel, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 px-2 py-1 text-xs text-muted-foreground',
                  isActive && 'text-foreground',
                )
              }
            >
              <Icon className="h-5 w-5" />
              {shortLabel ?? label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
