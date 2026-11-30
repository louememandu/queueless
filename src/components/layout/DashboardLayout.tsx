import { useState, type ReactNode } from 'react'
import { Menu, Bell } from 'lucide-react'
import Sidebar from './Sidebar'

interface DashboardLayoutProps {
  children: ReactNode
  userEmail: string
  onLogout: () => void
  title: string
  description?: string
  actions?: ReactNode
}

function DashboardLayout({
  children,
  userEmail,
  onLogout,
  title,
  description,
  actions
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#F3F1EA]">
      <Sidebar
        userEmail={userEmail}
        onLogout={onLogout}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="min-h-screen lg:pl-[245px]">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#E7E6DF] bg-white/95 px-5 backdrop-blur-sm lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-[#52645A] hover:bg-[#F3F1EA] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <div>
              <h1 className="text-[15px] font-bold tracking-tight text-[#26372F]">
                {title}
              </h1>
              {description && (
                <p className="mt-0.5 hidden text-[11px] text-[#87938B] sm:block">
                  {description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {actions}

            <div className="hidden h-8 w-8 items-center justify-center rounded-full bg-[#E8EEE9] text-[#31594B] sm:flex">
              <Bell size={16} />
            </div>
          </div>
        </header>

        <main className="page-container">
          {children}
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout