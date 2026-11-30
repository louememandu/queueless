
import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  Activity,
  UserPlus,
  UserCheck,
  PlayCircle,
  CheckCircle2,
  Ban,
  UserCog,
  Search,
  RefreshCw,
  Clock3,
  CalendarDays,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import DashboardLayout from '../../components/layout/DashboardLayout'

type ActivityLog = {
  id: string
  salon_id: string
  queue_entry_id: string | null
  action: string
  description: string
  created_at: string
}

type QueueCustomer = {
  id: string
  customer_name: string
  ticket_number: number
}

type ActivityCategory =
  | 'joined'
  | 'assigned'
  | 'started'
  | 'completed'
  | 'cancelled'
  | 'stylist'
  | 'other'

type ActivityItem = ActivityLog & {
  customerName?: string
  ticketNumber?: number
}

function getCategory(action: string): ActivityCategory {
  const value = action.toLowerCase()

  if (value.includes('join') || value.includes('created')) return 'joined'
  if (value.includes('assign')) return 'assigned'
  if (value.includes('start') || value.includes('in_service')) return 'started'
  if (value.includes('complet')) return 'completed'
  if (value.includes('cancel')) return 'cancelled'
  if (value.includes('stylist') || value.includes('availability')) return 'stylist'

  return 'other'
}

function getCategoryLabel(category: ActivityCategory) {
  const labels: Record<ActivityCategory, string> = {
    joined: 'Customer joined',
    assigned: 'Stylist assigned',
    started: 'Service started',
    completed: 'Service completed',
    cancelled: 'Queue cancelled',
    stylist: 'Stylist update',
    other: 'Other activity',
  }

  return labels[category]
}

function getActivityIcon(category: ActivityCategory) {
  const iconProps = { size: 17 }

  switch (category) {
    case 'joined':
      return <UserPlus {...iconProps} />
    case 'assigned':
      return <UserCheck {...iconProps} />
    case 'started':
      return <PlayCircle {...iconProps} />
    case 'completed':
      return <CheckCircle2 {...iconProps} />
    case 'cancelled':
      return <Ban {...iconProps} />
    case 'stylist':
      return <UserCog {...iconProps} />
    default:
      return <Activity {...iconProps} />
  }
}

function getIconStyle(category: ActivityCategory) {
  const styles: Record<ActivityCategory, string> = {
    joined: 'bg-[#F5EEDC] text-[#A77D36]',
    assigned: 'bg-[#E8EEE9] text-[#31594B]',
    started: 'bg-[#E8EFF2] text-[#66899A]',
    completed: 'bg-[#E5EEE7] text-[#4E8062]',
    cancelled: 'bg-[#F7EAE8] text-[#B65F58]',
    stylist: 'bg-[#E8EEE9] text-[#718C7C]',
    other: 'bg-[#F3F1EA] text-[#718078]',
  }

  return styles[category]
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatTime(dateString: string) {
  return new Date(dateString).toLocaleTimeString('en-NG', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function ActivityPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [salonId, setSalonId] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')

  useEffect(() => {
    checkSession()
  }, [])

  async function checkSession() {
    const { data, error } = await supabase.auth.getSession()

    if (error || !data.session) {
      setLoading(false)
      return
    }

    setUserEmail(data.session.user.email ?? '')

    const { data: salon, error: salonError } = await supabase
      .from('salons')
      .select('id')
      .limit(1)
      .single()

    if (salonError) {
      console.error('Error loading salon:', salonError)
      setError('We could not load the salon information.')
      setLoading(false)
      return
    }

    setSalonId(salon.id)
    await loadActivity(salon.id)
  }

  async function loadActivity(id = salonId, showLoading = true) {
    if (!id) return

    if (showLoading) setLoading(true)
    else setRefreshing(true)

    setError('')

    try {
      const { data: logs, error: logsError } = await supabase
        .from('activity_logs')
        .select('id, salon_id, queue_entry_id, action, description, created_at')
        .eq('salon_id', id)
        .order('created_at', { ascending: false })

      if (logsError) throw logsError

      const queueEntryIds = [
        ...new Set(
          (logs ?? [])
            .map((log) => log.queue_entry_id)
            .filter((entryId): entryId is string => Boolean(entryId))
        ),
      ]

      let customers: QueueCustomer[] = []

      if (queueEntryIds.length > 0) {
        const { data: customerData, error: customerError } = await supabase
          .from('queue_entries')
          .select('id, customer_name, ticket_number')
          .in('id', queueEntryIds)

        if (customerError) throw customerError

        customers = customerData ?? []
      }

      const customerMap = new Map(
        customers.map((customer) => [customer.id, customer])
      )

      const formattedActivities: ActivityItem[] = (logs ?? []).map((log) => {
        const customer = log.queue_entry_id
          ? customerMap.get(log.queue_entry_id)
          : undefined

        return {
          ...log,
          customerName: customer?.customer_name,
          ticketNumber: customer?.ticket_number,
        }
      })

      setActivities(formattedActivities)
    } catch (err) {
      console.error('Error loading activity:', err)
      setError('We could not load the activity history. Please try again.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (!salonId) return

    const interval = setInterval(() => {
      loadActivity(salonId, false)
    }, 30000)

    return () => clearInterval(interval)
  }, [salonId])

  const filteredActivities = useMemo(() => {
    const now = new Date()

    return activities.filter((item) => {
      const category = getCategory(item.action)

      const searchText = [
        item.description,
        item.action,
        item.customerName ?? '',
        item.ticketNumber ? `#${item.ticketNumber}` : '',
      ]
        .join(' ')
        .toLowerCase()

      const matchesSearch = searchText.includes(search.toLowerCase())

      const matchesType =
        typeFilter === 'all' || category === typeFilter

      const activityDate = new Date(item.created_at)
      let matchesDate = true

      if (dateFilter === 'today') {
        matchesDate =
          activityDate.toDateString() === now.toDateString()
      } else if (dateFilter === '7days') {
        const startDate = new Date(now)
        startDate.setDate(now.getDate() - 7)
        startDate.setHours(0, 0, 0, 0)
        matchesDate = activityDate >= startDate
      } else if (dateFilter === '30days') {
        const startDate = new Date(now)
        startDate.setDate(now.getDate() - 30)
        startDate.setHours(0, 0, 0, 0)
        matchesDate = activityDate >= startDate
      }

      return matchesSearch && matchesType && matchesDate
    })
  }, [activities, search, typeFilter, dateFilter])

  const joinedCount = activities.filter(
    (item) => getCategory(item.action) === 'joined'
  ).length

  const completedCount = activities.filter(
    (item) => getCategory(item.action) === 'completed'
  ).length

  const groupedActivities = useMemo(() => {
    const groups: Record<string, ActivityItem[]> = {}

    filteredActivities.forEach((item) => {
      const date = formatDate(item.created_at)

      if (!groups[date]) groups[date] = []
      groups[date].push(item)
    })

    return Object.entries(groups)
  }, [filteredActivities])

  if (loading && !userEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#718078]">
        Loading activity...
      </div>
    )
  }

  if (!userEmail) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <DashboardLayout
      userEmail={userEmail}
      onLogout={async () => {
        await supabase.auth.signOut()
      }}
      title="Activity"
      description="Keep track of everything happening at Studio Arc."
      actions={
        <button
          onClick={() => loadActivity()}
          disabled={refreshing}
          className="secondary-button"
        >
          <RefreshCw
            size={14}
            className={refreshing ? 'animate-spin' : ''}
          />
          <span className="hidden sm:inline">
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </span>
        </button>
      }
    >
      <div className="space-y-6">

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="surface-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#718078]">
                Total activities
              </p>
              <div className="rounded-lg bg-[#E8EEE9] p-2 text-[#31594B]">
                <Activity size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#26372F]">
              {activities.length}
            </p>
            <p className="mt-1 text-xs text-[#9AA49D]">
              Recorded events
            </p>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#718078]">
                Customers joined
              </p>
              <div className="rounded-lg bg-[#F5EEDC] p-2 text-[#A77D36]">
                <UserPlus size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#26372F]">
              {joinedCount}
            </p>
            <p className="mt-1 text-xs text-[#9AA49D]">
              Queue registrations
            </p>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#718078]">
                Services completed
              </p>
              <div className="rounded-lg bg-[#E5EEE7] p-2 text-[#4E8062]">
                <CheckCircle2 size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#26372F]">
              {completedCount}
            </p>
            <p className="mt-1 text-xs text-[#9AA49D]">
              Completed queue entries
            </p>
          </div>
        </div>

        {/* Activity history */}
        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="section-title">Activity history</h2>
              <p className="mt-1 text-xs text-[#718078]">
                A chronological record of salon operations.
              </p>
            </div>

            <div className="relative w-full lg:w-64">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA49D]"
              />
              <input
                type="text"
                placeholder="Search activity..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input pl-9 search-input"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex flex-wrap gap-2 flex-1">
              {[
                { label: 'All', value: 'all' },
                { label: 'Joined', value: 'joined' },
                { label: 'Assigned', value: 'assigned' },
                { label: 'Started', value: 'started' },
                { label: 'Completed', value: 'completed' },
                { label: 'Cancelled', value: 'cancelled' },
                { label: 'Stylist updates', value: 'stylist' },
              ].map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setTypeFilter(filter.value)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    typeFilter === filter.value
                      ? 'bg-[#31594B] text-white'
                      : 'bg-[#F3F1EA] text-[#718078] hover:bg-[#E8EEE9]'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-44 shrink-0">
              <CalendarDays
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA49D]"
              />
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="form-input pl-9 search-input"
              >
                <option value="all">All time</option>
                <option value="today">Today</option>
                <option value="7days">Last 7 days</option>
                <option value="30days">Last 30 days</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-[#EBCFCA] bg-[#F7EAE8] p-3 text-sm text-[#B65F58]">
              {error}
            </div>
          )}

          {/* Timeline */}
          <div className="mt-6">
            {loading ? (
              <div className="py-14 text-center text-sm text-[#718078]">
                Loading activity history...
              </div>
            ) : filteredActivities.length === 0 ? (
              <div className="py-14 text-center">
                <Activity
                  size={28}
                  className="mx-auto text-[#9AA49D]"
                />
                <p className="mt-3 text-sm font-semibold text-[#26372F]">
                  No activities found
                </p>
                <p className="mt-1 text-xs text-[#718078]">
                  Try changing your search or filters.
                </p>
              </div>
            ) : (
              <div className="space-y-7">
                {groupedActivities.map(([date, items]) => (
                  <div key={date}>
                    <div className="mb-4 flex items-center gap-3">
                      <h3 className="text-xs font-bold text-[#26372F]">
                        {date}
                      </h3>
                      <div className="h-px flex-1 bg-[#E7E6DF]" />
                      <span className="text-[10px] text-[#9AA49D]">
                        {items.length} {items.length === 1 ? 'event' : 'events'}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {items.map((item) => {
                        const category = getCategory(item.action)

                        return (
                          <div
                            key={item.id}
                            className="flex gap-3 rounded-xl border border-[#E7E6DF] bg-white p-4"
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${getIconStyle(category)}`}
                            >
                              {getActivityIcon(category)}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-[#26372F]">
                                  {getCategoryLabel(category)}
                                </p>

                                <span className="flex items-center gap-1 text-[11px] text-[#9AA49D]">
                                  <Clock3 size={12} />
                                  {formatTime(item.created_at)}
                                </span>
                              </div>

                              <p className="mt-1 text-xs leading-5 text-[#718078]">
                                {item.description}
                              </p>

                              {(item.customerName || item.ticketNumber) && (
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  {item.customerName && (
                                    <span className="text-[11px] font-medium text-[#31594B]">
                                      {item.customerName}
                                    </span>
                                  )}

                                  {item.ticketNumber !== undefined && (
                                    <span className="rounded-md bg-[#F3F1EA] px-2 py-1 text-[10px] font-semibold text-[#718078]">
                                      Ticket #{item.ticketNumber}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-[#E7E6DF] pt-4">
            <p className="text-[11px] text-[#9AA49D]">
              Showing {filteredActivities.length} of {activities.length} recorded activities.
            </p>
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}

export default ActivityPage
