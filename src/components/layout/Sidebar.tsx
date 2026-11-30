
import {
  LayoutDashboard,
  Users,
  UserRound,
  Scissors,
  Activity,
  QrCode,
  Settings,
  LogOut,
  X
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

interface SidebarProps {
  userEmail: string
  onLogout: () => void
  mobileOpen?: boolean
  onClose?: () => void
}

const navigation = [
  {
    label: 'Overview',
    path: '/dashboard',
    icon: LayoutDashboard,
    end: true
  },
  {
    label: 'Customer queue',
    path: '/dashboard/queue',
    icon: Users
  },
  {
    label: 'Stylists',
    path: '/dashboard/stylists',
    icon: UserRound
  },
  {
    label: 'Services',
    path: '/dashboard/services',
    icon: Scissors
  },
  {
    label: 'Activity',
    path: '/dashboard/activity',
    icon: Activity
  },
  {
    label: 'QR codes',
    path: '/dashboard/qr',
    icon: QrCode
  }
]

function Sidebar({
  userEmail,
  onLogout,
  mobileOpen = false,
  onClose
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-[245px] flex-col
          border-r border-[#E7E6DF]
          bg-white
          transition-transform duration-200
          lg:translate-x-0
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* BRAND */}
        <div className="flex h-[76px] items-center justify-between border-b border-[#E7E6DF] px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#31594B]">
              <Scissors size={18} className="text-white" />
            </div>

            <div>
              <p className="text-[15px] font-bold tracking-tight text-[#26372F]">
                QueueLess
              </p>
              <p className="text-[10px] text-[#91A096]">
                Smart queues. Better service.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#718078] hover:bg-[#F3F1EA] lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* SALON */}
        <div className="px-4 pt-6 pb-3">
          <div className="flex items-center gap-3 rounded-xl bg-[#F3F1EA] p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E1EAE4] text-[#31594B]">
              <Scissors size={17} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#26372F]">
                Studio Arc
              </p>
              <p className="mt-0.5 text-[10px] text-[#718078]">
                Salon workspace
              </p>
            </div>
          </div>
        </div>

        {/* MAIN NAVIGATION */}
        <div className="px-4 pt-5">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[1.2px] text-[#A0AAA2]">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) => `
                    flex items-center gap-3 rounded-lg px-3 py-2.5
                    text-[12px] font-semibold transition-colors
                    ${
                      isActive
                        ? 'bg-[#E8EEE9] text-[#31594B]'
                        : 'text-[#718078] hover:bg-[#F7F7F3] hover:text-[#31594B]'
                    }
                  `}
                >
                  <Icon size={17} strokeWidth={1.9} />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* SETTINGS */}
        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[1.2px] text-[#A0AAA2]">
            Preferences
          </p>

          <NavLink
            to="/dashboard/settings"
            onClick={onClose}
            className={({ isActive }) => `
              flex items-center gap-3 rounded-lg px-3 py-2.5
              text-[12px] font-semibold transition-colors
              ${
                isActive
                  ? 'bg-[#E8EEE9] text-[#31594B]'
                  : 'text-[#718078] hover:bg-[#F7F7F3] hover:text-[#31594B]'
              }
            `}
          >
            <Settings size={17} strokeWidth={1.9} />
            Settings
          </NavLink>
        </div>

        <div className="flex-1" />

        {/* ACCOUNT */}
        <div className="border-t border-[#E7E6DF] p-4">
          <div className="mb-3 flex items-center gap-2.5 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8EEE9] text-xs font-bold text-[#31594B]">
              {userEmail.charAt(0).toUpperCase() || 'S'}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-[#26372F]">
                Staff account
              </p>
              <p className="truncate text-[10px] text-[#91A096]">
                {userEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-[#9A7772] transition-colors hover:bg-[#F7EAE8] hover:text-[#B65F58]"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
