
import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  CheckCircle,
  Clock,
  Users,
  Scissors,
  UserCheck,
  UserX,
  PauseCircle,
  RefreshCw,
  ArrowRight,
  AlertCircle,
  QrCode,
  Settings,
  Sparkles
} from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import { supabase } from '../../lib/supabase'

interface Salon {
  id: string
  name: string
  is_accepting_queue: boolean
}

interface QueueEntry {
  id: string
  salon_id: string
  customer_name: string
  ticket_number: number
  status: string
  estimated_wait_minutes: number
  joined_at: string
  updated_at?: string
}

interface Stylist {
  id: string
  name: string
  availability: string
  accepts_future_assignments: boolean
}

interface ActivityLog {
  id: string
  action: string
  description: string
  created_at: string
}

function DashboardPage() {
  const [sessionReady, setSessionReady] = useState(false)
  const [userEmail, setUserEmail] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [salon, setSalon] = useState<Salon | null>(null)
  const [entries, setEntries] = useState<QueueEntry[]>([])
  const [stylists, setStylists] = useState<Stylist[]>([])
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(false)
  const [actionError, setActionError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  // LOAD OVERVIEW DATA
  const loadDashboard = useCallback(async () => {
    const { data: salonData, error: salonError } = await supabase
      .from('salons')
      .select('id, name, is_accepting_queue')
      .eq('name', 'Studio Arc')
      .single()

    if (salonError) throw salonError

    const [queueResult, stylistResult, activityResult] =
      await Promise.all([
        supabase
          .from('queue_entries')
          .select('*')
          .eq('salon_id', salonData.id)
          .order('joined_at', { ascending: false }),

        supabase
          .from('stylists')
          .select('id, name, availability, accepts_future_assignments')
          .eq('salon_id', salonData.id)
          .order('name'),

        supabase
          .from('activity_logs')
          .select('id, action, description, created_at')
          .eq('salon_id', salonData.id)
          .order('created_at', { ascending: false })
          .limit(5)
      ])

    if (queueResult.error) throw queueResult.error
    if (stylistResult.error) throw stylistResult.error
    if (activityResult.error) throw activityResult.error

    setSalon(salonData)
    setEntries(queueResult.data ?? [])
    setStylists(stylistResult.data ?? [])
    setActivities(activityResult.data ?? [])
    setLastUpdated(new Date())
  }, [])

  // CHECK AUTHENTICATION
  useEffect(() => {
    let mounted = true

    async function initialise() {
      const {
        data: { session }
      } = await supabase.auth.getSession()

      if (!mounted) return

      setUserEmail(session?.user.email ?? '')
      setSessionReady(true)

      if (session) {
        setLoading(true)

        try {
          await loadDashboard()
        } catch (err) {
          console.error(err)
          if (mounted) {
            setActionError('Unable to load dashboard data.')
          }
        } finally {
          if (mounted) setLoading(false)
        }
      }
    }

    initialise()
    
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? '')

      if (!session) {
        setEntries([])
        setStylists([])
        setActivities([])
        setSalon(null)
        setLastUpdated(null)
        setActionError('')
        setPassword('')
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadDashboard])

  // AUTOMATIC REFRESH
  useEffect(() => {
    if (!userEmail) return

    const interval = setInterval(() => {
      loadDashboard().catch((err) => {
        console.error(err)
        setActionError('Unable to refresh dashboard data.')
      })
    }, 30000)

    return () => clearInterval(interval)
  }, [userEmail, loadDashboard])

  // MANUAL REFRESH
  async function handleRefresh() {
    setLoading(true)
    setActionError('')

    try {
      await loadDashboard()
    } catch (err) {
      console.error(err)
      setActionError('Unable to refresh dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  // LOGIN
  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoggingIn(true)
    setLoginError('')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) {
      setLoginError(error.message)
    } else {
      setPassword('')

      try {
        await loadDashboard()
      } catch (err) {
        console.error(err)
        setLoginError('Signed in, but the dashboard could not load.')
      }
    }

    setLoggingIn(false)
  }

  // LOGOUT
  async function handleLogout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('Logout failed:', error)
      setActionError('Unable to sign out. Please try again.')
    }
  }

  // TODAY'S DATE
  const isToday = (dateString: string) => {
    return new Date(dateString).toDateString() === new Date().toDateString()
  }

  // TODAY'S ENTRIES
  const todaysEntries = entries.filter((entry) => isToday(entry.joined_at))

  // TODAY'S COMPLETED SERVICES
  const completedToday = entries.filter(
    (entry) =>
      entry.status === 'completed' &&
      entry.updated_at &&
      isToday(entry.updated_at)
  ).length

  // LIVE QUEUE COUNTS
  const waitingCount = entries.filter(
    (entry) => entry.status === 'waiting'
  ).length

  const assignedCount = entries.filter(
    (entry) => entry.status === 'assigned'
  ).length

  const inServiceCount = entries.filter(
    (entry) => entry.status === 'in_service'
  ).length

  // STYLIST AVAILABILITY COUNTS
  const availableStylists = stylists.filter(
    (stylist) => stylist.availability === 'available'
  ).length

  const busyStylists = stylists.filter(
    (stylist) => stylist.availability === 'busy'
  ).length

  const pausedStylists = stylists.filter(
    (stylist) => stylist.availability === 'paused'
  ).length

  const unavailableStylists = stylists.filter(
    (stylist) => stylist.availability === 'unavailable'
  ).length

  // AVERAGE ESTIMATED WAIT
  const waitingEntries = entries.filter(
    (entry) => entry.status === 'waiting'
  )

  const averageWait =
    waitingEntries.length > 0
      ? Math.round(
          waitingEntries.reduce(
            (total, entry) => total + (entry.estimated_wait_minutes || 0),
            0
          ) / waitingEntries.length
        )
      : 0

  // FORMAT ACTIVITY ACTION
  const formatAction = (action: string) => {
    return action
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  }

  // FORMAT TIME
  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-NG', {
      hour: 'numeric',
      minute: '2-digit'
    })
  }

  // INITIAL LOADING
  if (!sessionReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F1EA] text-sm text-[#718078]">
        Loading...
      </div>
    )
  }

  // LOGIN SCREEN
  if (!userEmail) {
    return (
      <main className="min-h-screen bg-[#F3F1EA] flex items-center justify-center p-5">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-[390px] bg-white border border-[#E7E6DF] rounded-2xl p-7 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#31594B]">
              <Scissors size={20} className="text-white" />
            </div>

            <div>
              <p className="text-[15px] font-bold text-[#26372F]">
                QueueLess
              </p>
              <p className="text-[10px] text-[#91A096]">
                Smart queues. Better service.
              </p>
            </div>
          </div>

          <div className="mt-9">
            <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#718C7C]">
              Studio Arc
            </p>

            <h1 className="text-[25px] font-bold tracking-tight text-[#26372F] mt-2">
              Welcome back
            </h1>

            <p className="text-xs text-[#718078] mt-2">
              Sign in to manage your salon queue.
            </p>
          </div>

          <label className="block text-xs font-semibold text-[#26372F] mt-7 mb-2">
            Email address
          </label>

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@example.com"
            className="form-input"
          />

          <label className="block text-xs font-semibold text-[#26372F] mt-5 mb-2">
            Password
          </label>

          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="form-input"
          />

          {loginError && (
            <p className="text-xs text-[#B65F58] bg-[#F7EAE8] rounded-lg p-3 mt-4">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="primary-button w-full mt-6"
          >
            {loggingIn ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="text-[10px] text-[#9AA49D] text-center mt-6">
            QueueLess · Smart queues. Better service.
          </p>
        </form>
      </main>
    )
  }

  // OVERVIEW
  return (
    <DashboardLayout
      userEmail={userEmail}
      onLogout={handleLogout}
      title="Overview"
      description="A snapshot of what's happening at your salon today."
      actions={
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="secondary-button"
        >
          <RefreshCw
            size={14}
            className={loading ? 'animate-spin' : ''}
          />
          <span className="hidden sm:inline">
            {loading ? 'Refreshing...' : 'Refresh'}
          </span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* ERROR MESSAGE */}
        {actionError && (
          <div className="flex items-center gap-2 rounded-xl border border-[#EBCBC6] bg-[#F9EEEC] p-3 text-sm text-[#A65349]">
            <AlertCircle size={16} />
            {actionError}
          </div>
        )}

        {/* WELCOME */}
        <section className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#26372F]">
              {salon?.name ?? 'Studio Arc'}
            </h2>
            <p className="text-xs text-[#718078] mt-1">
              Here's how your salon is performing.
            </p>
          </div>

          <div
            className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${
              salon?.is_accepting_queue
                ? 'bg-[#E8EEE9] text-[#31594B]'
                : 'bg-[#F7EAE8] text-[#A65349]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                salon?.is_accepting_queue ? 'bg-[#4E8062]' : 'bg-[#B65F58]'
              }`}
            />
            {salon?.is_accepting_queue
              ? 'Accepting customers'
              : 'Queue currently closed'}
          </div>
        </section>

        {/* TODAY'S PERFORMANCE */}
        <section>
          <div className="mb-3">
            <h2 className="text-sm font-bold text-[#26372F]">
              Today's performance
            </h2>
            <p className="text-[11px] text-[#91A096] mt-1">
              A summary of today's customer activity.
            </p>
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {[
              {
                label: 'Customers joined',
                value: todaysEntries.length,
                description: 'Joined the queue today',
                icon: Users,
                iconColor: 'text-[#66816F]',
                iconBg: 'bg-[#E8EEE9]'
              },
              {
                label: 'Services completed',
                value: completedToday,
                description: 'Completed today',
                icon: CheckCircle,
                iconColor: 'text-[#4E8062]',
                iconBg: 'bg-[#E5EEE7]'
              },
              {
                label: 'Waiting',
                value: waitingCount,
                description: 'Awaiting assignment',
                icon: Clock,
                iconColor: 'text-[#A77D36]',
                iconBg: 'bg-[#F5EEDC]'
              },
              {
                label: 'In service',
                value: inServiceCount,
                description: 'Currently being served',
                icon: Scissors,
                iconColor: 'text-[#31594B]',
                iconBg: 'bg-[#E8EEE9]'
              }
            ].map((stat) => {
              const Icon = stat.icon

              return (
                <div
                  key={stat.label}
                  className="surface-card p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-[#718078]">
                      {stat.label}
                    </p>

                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${stat.iconBg}`}>
                      <Icon size={15} className={stat.iconColor} />
                    </div>
                  </div>

                  <p className="mt-3 text-2xl font-bold tracking-tight text-[#26372F]">
                    {stat.value}
                  </p>

                  <p className="mt-1 text-[10px] text-[#9AA49D]">
                    {stat.description}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* LIVE OPERATIONS */}
        <section className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-4">
          {/* QUEUE SNAPSHOT */}
          <div className="surface-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#26372F]">
                  Live queue
                </h2>
                <p className="text-[11px] text-[#91A096] mt-1">
                  Current customer distribution.
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EEE9]">
                <Activity size={17} className="text-[#31594B]" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-6">
              <div className="rounded-xl bg-[#F8F5EC] p-3">
                <p className="text-[10px] font-medium text-[#8B754B]">
                  Waiting
                </p>
                <p className="text-xl font-bold text-[#26372F] mt-2">
                  {waitingCount}
                </p>
              </div>

              <div className="rounded-xl bg-[#EDF1ED] p-3">
                <p className="text-[10px] font-medium text-[#66816F]">
                  Assigned
                </p>
                <p className="text-xl font-bold text-[#26372F] mt-2">
                  {assignedCount}
                </p>
              </div>

              <div className="rounded-xl bg-[#E8EEE9] p-3">
                <p className="text-[10px] font-medium text-[#31594B]">
                  In service
                </p>
                <p className="text-xl font-bold text-[#26372F] mt-2">
                  {inServiceCount}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#EEEDE6] pt-4">
              <div>
                <p className="text-[11px] text-[#718078]">
                  Average estimated wait
                </p>
                <p className="text-lg font-bold text-[#26372F] mt-1">
                  {averageWait} <span className="text-xs font-medium text-[#91A096]">minutes</span>
                </p>
              </div>

              <Link
                to="/dashboard/queue"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#31594B] hover:text-[#203F33]"
              >
                Manage queue
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* STYLIST AVAILABILITY */}
          <div className="surface-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#26372F]">
                  Stylist availability
                </h2>
                <p className="text-[11px] text-[#91A096] mt-1">
                  Your team's current status.
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EEE9]">
                <Scissors size={17} className="text-[#31594B]" />
              </div>
            </div>

            <div className="space-y-4 mt-6">
              {[
                {
                  label: 'Available',
                  count: availableStylists,
                  icon: UserCheck,
                  color: 'bg-[#4E8062]'
                },
                {
                  label: 'Busy',
                  count: busyStylists,
                  icon: Users,
                  color: 'bg-[#C49A50]'
                },
                {
                  label: 'Paused',
                  count: pausedStylists,
                  icon: PauseCircle,
                  color: 'bg-[#9AA49D]'
                },
                {
                  label: 'Unavailable',
                  count: unavailableStylists,
                  icon: UserX,
                  color: 'bg-[#B65F58]'
                }
              ].map((item) => {

                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${item.color}`} />
                      <span className="text-xs text-[#59675F]">
                        {item.label}
                      </span>
                    </div>

                    <span className="text-sm font-bold text-[#26372F]">
                      {item.count}
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="mt-5 border-t border-[#EEEDE6] pt-4">
              <Link
                to="/dashboard/stylists"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#31594B] hover:text-[#203F33]"
              >
                Manage stylists
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>

        {/* RECENT ACTIVITY AND QUICK LINKS */}
        <section className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-4">
          {/* RECENT ACTIVITY */}
          <div className="surface-card p-5">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-sm font-bold text-[#26372F]">
                  Recent activity
                </h2>
                <p className="text-[11px] text-[#91A096] mt-1">
                  The latest updates from your salon.
                </p>
              </div>

              <Activity size={17} className="text-[#718C7C]" />
            </div>

            {activities.length === 0 ? (
              <div className="py-8 text-center">
                <Sparkles
                  size={23}
                  className="mx-auto text-[#AAB7AD]"
                />
                <p className="text-xs font-semibold text-[#59675F] mt-3">
                  No activity yet
                </p>
                <p className="text-[11px] text-[#9AA49D] mt-1">
                  Customer and queue updates will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {activities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EDF1ED]">
                      <Activity
                        size={14}
                        className="text-[#66816F]"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#35463C]">
                        {formatAction(activity.action)}
                      </p>
                      <p className="text-[11px] leading-relaxed text-[#718078] mt-1">
                        {activity.description}
                      </p>
                      <p className="text-[10px] text-[#A0AAA2] mt-1">
                        {formatTime(activity.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 border-t border-[#EEEDE6] pt-4">
              <Link
                to="/dashboard/activity"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#31594B] hover:text-[#203F33]"
              >
                View all activity
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* QUICK LINKS */}
          <div className="surface-card p-5">
            <h2 className="text-sm font-bold text-[#26372F]">
              Quick access
            </h2>
            <p className="text-[11px] text-[#91A096] mt-1">
              Shortcuts to your salon tools.
            </p>

            <div className="space-y-2 mt-5">
              {[
                {
                  title: 'Customer queue',
                  description: 'Assign stylists and manage customers',
                  icon: Users,
                  to: '/dashboard/queue'
                },
                {
                  title: 'QR codes',
                  description: 'Display your customer joining QR code',
                  icon: QrCode,
                  to: '/dashboard/qr'
                },
                {
                  title: 'Settings',
                  description: 'Update your salon information',
                  icon: Settings,
                  to: '/dashboard/settings'
                }
              ].map((item) => {
                const Icon = item.icon

                return (
                  <Link
                    key={item.title}
                    to={item.to}
                    className="flex items-center gap-3 rounded-xl border border-[#EEEDE6] p-3 transition-colors hover:bg-[#F8F7F2]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8EEE9]">
                      <Icon size={16} className="text-[#31594B]" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#35463C]">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-[#91A096] mt-1">
                        {item.description}
                      </p>
                    </div>

                    <ArrowRight
                      size={14}
                      className="shrink-0 text-[#91A096]"
                    />
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* LAST UPDATED */}
        <div className="flex justify-center pt-1">
          <p className="text-[10px] text-[#A0AAA2]">
            {lastUpdated
              ? `Last updated at ${lastUpdated.toLocaleTimeString('en-NG', {
                  hour: 'numeric',
                  minute: '2-digit'
                })} · Refreshes every 30 seconds`
              : 'QueueLess management dashboard'}
          </p>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default DashboardPage
