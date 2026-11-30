
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  Search,
  RefreshCw,
  Users,
  Clock,
  UserRound,
  Sparkles,
  Play,
  Check,
  X,
  AlertCircle
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import DashboardLayout from '../../components/layout/DashboardLayout'

interface Salon {
  id: string
  name: string
}

interface Service {
  id: string
  name: string
  duration_minutes: number
}

interface Stylist {
  id: string
  name: string
  specialisations: string[]
  availability: string
  accepts_future_assignments: boolean
}

interface QueueEntry {
  id: string
  salon_id: string
  service_id: string
  stylist_id: string | null
  preferred_stylist_id: string | null
  customer_name: string
  ticket_number: number
  status: string
  estimated_wait_minutes: number
  joined_at: string
}

type QueueFilter =
  | 'all'
  | 'waiting'
  | 'assigned'
  | 'in_service'
  | 'completed'
  | 'cancelled'

const filters: { label: string; value: QueueFilter }[] = [
  { label: 'Active', value: 'all' },
  { label: 'Waiting', value: 'waiting' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'In service', value: 'in_service' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' }
]

function CustomerQueuePage() {
  const [sessionReady, setSessionReady] = useState(false)
  const [userEmail, setUserEmail] = useState('')

  const [salon, setSalon] = useState<Salon | null>(null)
  const [entries, setEntries] = useState<QueueEntry[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [stylists, setStylists] = useState<Stylist[]>([])

  const [filter, setFilter] = useState<QueueFilter>('all')
  const [search, setSearch] = useState('')
  const [selectedStylists, setSelectedStylists] = useState<Record<string, string>>({})
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadQueue = useCallback(async () => {
    const { data: salonData, error: salonError } = await supabase
      .from('salons')
      .select('id, name')
      .eq('name', 'Studio Arc')
      .single()

    if (salonError) throw salonError

    const [queueResult, serviceResult, stylistResult] = await Promise.all([
      supabase
        .from('queue_entries')
        .select('*')
        .eq('salon_id', salonData.id)
        .order('joined_at', { ascending: true }),

      supabase
        .from('services')
        .select('id, name, duration_minutes')
        .eq('salon_id', salonData.id),

      supabase
        .from('stylists')
        .select('*')
        .eq('salon_id', salonData.id)
        .order('name')
    ])

    if (queueResult.error) throw queueResult.error
    if (serviceResult.error) throw serviceResult.error
    if (stylistResult.error) throw stylistResult.error

    setSalon(salonData)
    setEntries(queueResult.data ?? [])
    setServices(serviceResult.data ?? [])
    setStylists(stylistResult.data ?? [])
  }, [])

  useEffect(() => {
    let mounted = true

    async function initialise() {
      const {
        data: { session }
      } = await supabase.auth.getSession()

      if (!mounted) return

      if (!session) {
        setSessionReady(true)
        setLoading(false)
        return
      }

      setUserEmail(session.user.email ?? '')
      setSessionReady(true)

      try {
        await loadQueue()
      } catch (err) {
        console.error(err)
        setError('Unable to load the customer queue.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initialise()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUserEmail('')
      } else {
        setUserEmail(session.user.email ?? '')
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadQueue])

  useEffect(() => {
    if (!userEmail) return

    const interval = setInterval(() => {
      loadQueue().catch(console.error)
    }, 10000)

    return () => clearInterval(interval)
  }, [userEmail, loadQueue])

  const serviceFor = (serviceId: string) =>
    services.find((service) => service.id === serviceId)

  const stylistFor = (stylistId: string | null) =>
    stylists.find((stylist) => stylist.id === stylistId)

  const workloadFor = (stylistId: string) =>
    entries.filter(
      (entry) =>
        entry.stylist_id === stylistId &&
        ['assigned', 'in_service'].includes(entry.status)
    ).length

  const eligibleStylistsFor = (entry: QueueEntry) => {
    const service = serviceFor(entry.service_id)

    if (!service) return []

    return stylists
      .filter(
        (stylist) =>
          stylist.specialisations.includes(service.name) &&
          ['available', 'busy'].includes(stylist.availability) &&
          stylist.accepts_future_assignments
      )
      .sort((a, b) => workloadFor(a.id) - workloadFor(b.id))
  }

  const recommendationFor = (entry: QueueEntry) => {
    const eligible = eligibleStylistsFor(entry)

    if (eligible.length === 0) return null

    const preferred = eligible.find(
      (stylist) => stylist.id === entry.preferred_stylist_id
    )

    return preferred ?? eligible[0]
  }

  const queuePositionFor = (entry: QueueEntry) => {
    if (entry.status !== 'waiting') return null

    return (
      entries.filter(
        (other) =>
          other.status === 'waiting' &&
          other.ticket_number < entry.ticket_number
      ).length + 1
    )
  }

  const filteredEntries = useMemo(() => {
    let result = entries

    if (filter === 'all') {
      result = result.filter((entry) =>
        ['waiting', 'assigned', 'in_service'].includes(entry.status)
      )
    } else {
      result = result.filter((entry) => entry.status === filter)
    }

    const query = search.trim().toLowerCase()

    if (query) {
      result = result.filter(
        (entry) =>
          entry.customer_name.toLowerCase().includes(query) ||
          String(entry.ticket_number).includes(query) ||
          (serviceFor(entry.service_id)?.name ?? '')
            .toLowerCase()
            .includes(query)
      )
    }

    return result
  }, [entries, filter, search, services])

  async function updateEntry(
    entry: QueueEntry,
    updates: Partial<QueueEntry>,
    action: string,
    description: string
  ) {
    setUpdatingId(entry.id)
    setError('')

    try {
      const { error: updateError } = await supabase
        .from('queue_entries')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', entry.id)

      if (updateError) throw updateError

      const { error: logError } = await supabase
        .from('activity_logs')
        .insert({
          salon_id: entry.salon_id,
          queue_entry_id: entry.id,
          action,
          description
        })

      if (logError) {
        console.error('Activity log error:', logError)
      }

      await loadQueue()
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update this queue entry.'
      )
    } finally {
      setUpdatingId(null)
    }
  }

  async function assignStylist(entry: QueueEntry, stylistId: string) {
    const stylist = stylistFor(stylistId)

    if (!stylist || !eligibleStylistsFor(entry).some((s) => s.id === stylistId)) {
      setError('Please select an eligible stylist for this service.')
      return
    }

    await updateEntry(
      entry,
      { stylist_id: stylistId, status: 'assigned' },
      'stylist_assigned',
      `${stylist.name} was assigned to ticket #${entry.ticket_number}.`
    )

    setSelectedStylists((current) => {
      const updated = { ...current }
      delete updated[entry.id]
      return updated
    })
  }

  const counts = {
    waiting: entries.filter((e) => e.status === 'waiting').length,
    assigned: entries.filter((e) => e.status === 'assigned').length,
    inService: entries.filter((e) => e.status === 'in_service').length,
    completed: entries.filter((e) => e.status === 'completed').length
  }

  if (!sessionReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading...
      </div>
    )
  }

  if (!userEmail) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <DashboardLayout
      userEmail={userEmail}
      onLogout={() => supabase.auth.signOut()}
      title="Customer queue"
      description="View customers and manage their progress."
      actions={
        <button
          onClick={() => loadQueue().catch(console.error)}
          className="secondary-button"
        >
          <RefreshCw size={14} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div>
          <h2 className="page-title">Customer queue</h2>
          <p className="page-description">
            Manage walk-in customers at {salon?.name ?? 'your salon'}.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-[#E9C8C4] bg-[#F7EAE8] p-3 text-sm text-[#B65F58]">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { label: 'Waiting', value: counts.waiting, icon: Clock },
            { label: 'Assigned', value: counts.assigned, icon: UserRound },
            { label: 'In service', value: counts.inService, icon: Users },
            { label: 'Completed', value: counts.completed, icon: Check }
          ].map((item) => {
            const Icon = item.icon

            return (
              <div key={item.label} className="surface-card p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#718078]">{item.label}</p>
                  <Icon size={16} className="text-[#718C7C]" />
                </div>
                <p className="mt-3 text-2xl font-bold text-[#26372F]">
                  {item.value}
                </p>
              </div>
            )
          })}
        </div>

        <section className="surface-card overflow-hidden">
          <div className="space-y-4 border-b border-[#E7E6DF] p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="section-title">Queue entries</h3>
                <p className="mt-1 text-xs text-[#87938B]">
                  {filteredEntries.length} customer
                  {filteredEntries.length === 1 ? '' : 's'} in this view
                </p>
              </div>

              <div className="relative w-full lg:max-w-xs">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA49D]"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, ticket or service..."
                  className="form-input pl-9 search-input"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {filters.map((item) => (
                <button
                  key={item.value}
                  onClick={() => setFilter(item.value)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    filter === item.value
                      ? 'bg-[#31594B] text-white'
                      : 'border border-[#E7E6DF] bg-white text-[#718078] hover:bg-[#F7F8F5]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-[#87938B]">
              Loading customer queue...
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="p-12 text-center">
              <Users size={30} className="mx-auto text-[#B9C4BB]" />
              <p className="mt-3 text-sm font-semibold text-[#26372F]">
                No customers found
              </p>
              <p className="mt-1 text-xs text-[#87938B]">
                Try another filter or search term.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E7E6DF]">
              {filteredEntries.map((entry) => {
                const service = serviceFor(entry.service_id)
                const assignedStylist = stylistFor(entry.stylist_id)
                const preferredStylist = stylistFor(entry.preferred_stylist_id)
                const eligible = eligibleStylistsFor(entry)
                const recommendation = recommendationFor(entry)
                const selectedStylist =
                  selectedStylists[entry.id] ?? recommendation?.id ?? ''
                const isUpdating = updatingId === entry.id

                const statusStyle =
                  entry.status === 'waiting'
                    ? 'status-waiting'
                    : entry.status === 'assigned'
                      ? 'status-assigned'
                      : entry.status === 'in_service'
                        ? 'status-in-service'
                        : entry.status === 'completed'
                          ? 'status-completed'
                          : 'status-cancelled'

                return (
                  <article
                    key={entry.id}
                    className="grid gap-5 p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8EEE9] text-sm font-bold text-[#31594B]">
                          #{entry.ticket_number}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-[#26372F]">
                              {entry.customer_name}
                            </h4>
                            <span className={`status-badge ${statusStyle}`}>
                              {entry.status.replace('_', ' ')}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-[#718078]">
                            {service?.name ?? 'Unknown service'}
                            {service ? ` · ${service.duration_minutes} min` : ''}
                          </p>

                          <p className="mt-2 text-[11px] text-[#9AA49D]">
                            Joined{' '}
                            {new Date(entry.joined_at).toLocaleTimeString(
                              'en-NG',
                              { hour: 'numeric', minute: '2-digit' }
                            )}
                          </p>
                        </div>
                      </div>

                      {entry.status === 'waiting' && (
                        <div className="mt-4 grid grid-cols-2 gap-3">
                          <div className="surface-card-soft p-3">
                            <p className="text-[10px] text-[#87938B]">
                              Queue position
                            </p>
                            <p className="mt-1 text-lg font-bold text-[#26372F]">
                              #{queuePositionFor(entry)}
                            </p>
                          </div>

                          <div className="surface-card-soft p-3">
                            <p className="text-[10px] text-[#87938B]">
                              Preferred stylist
                            </p>
                            <p className="mt-1 truncate text-sm font-semibold text-[#26372F]">
                              {preferredStylist?.name ?? 'No preference'}
                            </p>
                          </div>
                        </div>
                      )}

                      {['assigned', 'in_service'].includes(entry.status) && (
                        <div className="mt-4 rounded-lg bg-[#F5F7F3] p-3">
                          <p className="text-[10px] text-[#87938B]">
                            {entry.status === 'assigned'
                              ? 'Assigned stylist'
                              : 'Currently serving'}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[#31594B]">
                            {assignedStylist?.name ?? 'Not assigned'}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-3 xl:border-l xl:border-[#E7E6DF] xl:pl-5">
                      {entry.status === 'waiting' && (
                        <>
                          <div className="rounded-xl bg-[#E8EEE9] p-3">
                            <div className="flex items-center gap-2 text-xs font-semibold text-[#31594B]">
                              <Sparkles size={14} />
                              QueueLess recommendation
                            </div>
                            <p className="mt-2 text-sm font-bold text-[#26372F]">
                              {recommendation?.name ?? 'No eligible stylist'}
                            </p>
                            <p className="mt-1 text-[11px] text-[#718078]">
                              {recommendation
                                ? `${workloadFor(recommendation.id)} active assignment(s)`
                                : 'No stylist is currently accepting this service.'}
                            </p>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-[#52645A]">
                              Assign stylist
                            </label>
                            <select
                              value={selectedStylist}
                              disabled={isUpdating || eligible.length === 0}
                              onChange={(e) =>
                                setSelectedStylists((current) => ({
                                  ...current,
                                  [entry.id]: e.target.value
                                }))
                              }
                              className="form-input"
                            >
                              <option value="">Select a stylist</option>
                              {eligible.map((stylist) => (
                                <option key={stylist.id} value={stylist.id}>
                                  {stylist.name}
                                  {stylist.id === recommendation?.id
                                    ? ' (Recommended)'
                                    : ''}
                                  {' · '}
                                  {stylist.availability}
                                  {' · '}
                                  {workloadFor(stylist.id)} active
                                </option>
                              ))}
                            </select>
                          </div>

                          <button
                            disabled={
                              isUpdating ||
                              !selectedStylist ||
                              !eligible.some((s) => s.id === selectedStylist)
                            }
                            onClick={() => assignStylist(entry, selectedStylist)}
                            className="primary-button w-full disabled:opacity-40"
                          >
                            <Check size={15} />
                            Assign stylist
                          </button>

                          <button
                            disabled={isUpdating}
                            onClick={() =>
                              updateEntry(
                                entry,
                                { status: 'cancelled' },
                                'queue_cancelled',
                                `Ticket #${entry.ticket_number} was cancelled.`
                              )
                            }
                            className="flex items-center justify-center gap-1 py-1 text-xs font-semibold text-[#B65F58] hover:text-[#914943] disabled:opacity-50"
                          >
                            <X size={14} />
                            Cancel queue entry
                          </button>
                        </>
                      )}

                      {entry.status === 'assigned' && (
                        <button
                          disabled={isUpdating}
                          onClick={() =>
                            updateEntry(
                              entry,
                              { status: 'in_service' },
                              'service_started',
                              `Service started for ticket #${entry.ticket_number}.`
                            )
                          }
                          className="primary-button mt-auto w-full disabled:opacity-50"
                        >
                          <Play size={15} />
                          Start service
                        </button>
                      )}

                      {entry.status === 'in_service' && (
                        <button
                          disabled={isUpdating}
                          onClick={() =>
                            updateEntry(
                              entry,
                              { status: 'completed' },
                              'service_completed',
                              `Service completed for ticket #${entry.ticket_number}.`
                            )
                          }
                          className="primary-button mt-auto w-full disabled:opacity-50"
                        >
                          <Check size={15} />
                          Complete service
                        </button>
                      )}

                      {isUpdating && (
                        <p className="text-center text-xs text-[#87938B]">
                          Updating...
                        </p>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}

export default CustomerQueuePage
