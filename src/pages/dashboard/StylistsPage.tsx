
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  UserRound,
  Scissors,
  RefreshCw,
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
  Users
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import DashboardLayout from '../../components/layout/DashboardLayout'

interface Salon {
  id: string
  name: string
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
  stylist_id: string | null
  status: string
}

type Availability = 'available' | 'busy' | 'paused' | 'unavailable'

function StylistsPage() {
  const [sessionReady, setSessionReady] = useState(false)
  const [userEmail, setUserEmail] = useState('')

  const [salon, setSalon] = useState<Salon | null>(null)
  const [stylists, setStylists] = useState<Stylist[]>([])
  const [entries, setEntries] = useState<QueueEntry[]>([])

  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadStylists = useCallback(async () => {
    const { data: salonData, error: salonError } = await supabase
      .from('salons')
      .select('id, name')
      .eq('name', 'Studio Arc')
      .single()

    if (salonError) throw salonError

    const [stylistResult, queueResult] = await Promise.all([
      supabase
        .from('stylists')
        .select('*')
        .eq('salon_id', salonData.id)
        .order('name'),

      supabase
        .from('queue_entries')
        .select('id, stylist_id, status')
        .eq('salon_id', salonData.id)
    ])

    if (stylistResult.error) throw stylistResult.error
    if (queueResult.error) throw queueResult.error

    setSalon(salonData)
    setStylists(stylistResult.data ?? [])
    setEntries(queueResult.data ?? [])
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
        await loadStylists()
      } catch (err) {
        console.error(err)
        setError('Unable to load stylist information.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initialise()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? '')
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadStylists])

  useEffect(() => {
    if (!userEmail) return

    const interval = setInterval(() => {
      loadStylists().catch(console.error)
    }, 10000)

    return () => clearInterval(interval)
  }, [userEmail, loadStylists])

  const workloadFor = (stylistId: string) =>
    entries.filter(
      (entry) =>
        entry.stylist_id === stylistId &&
        ['assigned', 'in_service'].includes(entry.status)
    ).length

  const filteredStylists = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return stylists

    return stylists.filter(
      (stylist) =>
        stylist.name.toLowerCase().includes(query) ||
        stylist.specialisations.some((service) =>
          service.toLowerCase().includes(query)
        )
    )
  }, [stylists, search])

  const counts = {
    available: stylists.filter((s) => s.availability === 'available').length,
    busy: stylists.filter((s) => s.availability === 'busy').length,
    paused: stylists.filter((s) => s.availability === 'paused').length,
    unavailable: stylists.filter((s) => s.availability === 'unavailable').length
  }


async function changeAvailability(
  stylist: Stylist,
  availability: Availability
) {
  setUpdatingId(stylist.id)
  setError('')
  setSuccess('')

  try {
    // Avoid recording changes when availability hasn't changed
    if (stylist.availability === availability) {
      setUpdatingId(null)
      return
    }

    if (!salon?.id) {
      throw new Error('Salon information is unavailable.')
    }

    const previousAvailability = stylist.availability

    // Update stylist availability
    const { error: updateError } = await supabase
      .from('stylists')
      .update({
        availability,
        accepts_future_assignments:
          availability === 'available' || availability === 'busy'
      })
      .eq('id', stylist.id)

    if (updateError) throw updateError

    // Record the availability change
    const { error: activityError } = await supabase
      .from('activity_logs')
      .insert({
        salon_id: salon.id,
        queue_entry_id: null,
        action: 'stylist_availability_updated',
        description: `${stylist.name}'s availability changed from ${previousAvailability} to ${availability}.`
      })

    if (activityError) throw activityError

    await loadStylists()

    setSuccess(
      `${stylist.name}'s availability has been updated.`
    )
  } catch (err) {
    console.error(err)

    setError(
      err instanceof Error
        ? err.message
        : 'Unable to update stylist availability.'
    )
  } finally {
    setUpdatingId(null)
  }
}


  const availabilityStyle = (availability: string) => {
    switch (availability) {
      case 'available':
        return 'bg-[#E5EEE7] text-[#4E8062]'
      case 'busy':
        return 'bg-[#F5EEDC] text-[#A77D36]'
      case 'paused':
        return 'bg-[#E8EFF2] text-[#66899A]'
      default:
        return 'bg-[#F7EAE8] text-[#B65F58]'
    }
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
      title="Stylists"
      description="Manage your team and their availability."
      actions={
        <button
          onClick={() => loadStylists().catch(console.error)}
          className="secondary-button"
        >
          <RefreshCw size={14} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div>
          <h2 className="page-title">Your stylists</h2>
          <p className="page-description">
            Manage your team at {salon?.name ?? 'your salon'} and keep track
            of who is available to serve customers.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-[#E9C8C4] bg-[#F7EAE8] p-3 text-sm text-[#B65F58]">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-[#C9DCCF] bg-[#E5EEE7] p-3 text-sm text-[#4E8062]">
            <CheckCircle size={17} className="shrink-0" />
            {success}
          </div>
        )}

        {/* AVAILABILITY SUMMARY */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            {
              label: 'Available',
              value: counts.available,
              description: 'Ready for assignments',
              icon: CheckCircle,
              color: 'text-[#4E8062]',
              background: 'bg-[#E5EEE7]'
            },
            {
              label: 'Busy',
              value: counts.busy,
              description: 'Accepting future assignments',
              icon: Clock,
              color: 'text-[#A77D36]',
              background: 'bg-[#F5EEDC]'
            },
            {
              label: 'Paused',
              value: counts.paused,
              description: 'Not accepting assignments',
              icon: UserRound,
              color: 'text-[#66899A]',
              background: 'bg-[#E8EFF2]'
            },
            {
              label: 'Unavailable',
              value: counts.unavailable,
              description: 'Not accepting assignments',
              icon: Users,
              color: 'text-[#B65F58]',
              background: 'bg-[#F7EAE8]'
            }
          ].map((item) => {
            const Icon = item.icon

            return (
              <div key={item.label} className="surface-card p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[#718078]">
                    {item.label}
                  </p>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.background}`}
                  >
                    <Icon size={16} className={item.color} />
                  </div>
                </div>

                <p className="mt-3 text-2xl font-bold text-[#26372F]">
                  {item.value}
                </p>

                <p className="mt-1 text-[10px] text-[#9AA49D]">
                  {item.description}
                </p>
              </div>
            )
          })}
        </div>

        {/* STYLIST LIST */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="section-title">Team members</h3>
              <p className="mt-1 text-xs text-[#87938B]">
                {stylists.length} registered stylists
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA49D]"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search stylists or services..."
                className="form-input pl-9 search-input"
              />
            </div>
          </div>

          {loading ? (
            <div className="surface-card p-12 text-center text-sm text-[#87938B]">
              Loading stylists...
            </div>
          ) : filteredStylists.length === 0 ? (
            <div className="surface-card p-12 text-center">
              <Users size={30} className="mx-auto text-[#B9C4BB]" />
              <p className="mt-3 text-sm font-semibold text-[#26372F]">
                No stylists found
              </p>
              <p className="mt-1 text-xs text-[#87938B]">
                Try searching for another name or service.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredStylists.map((stylist) => {
                const workload = workloadFor(stylist.id)

                return (
                  <article
                    key={stylist.id}
                    className="surface-card p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8EEE9] text-[#31594B]">
                          <UserRound size={21} />
                        </div>

                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-[#26372F]">
                            {stylist.name}
                          </h4>
                          <p className="mt-1 text-[11px] text-[#87938B]">
                            Studio Arc stylist
                          </p>
                        </div>
                      </div>

                      <span
                        className={`status-badge capitalize ${availabilityStyle(
                          stylist.availability
                        )}`}
                      >
                        {stylist.availability}
                      </span>
                    </div>

                    <div className="mt-5">
                      <div className="flex items-center gap-2">
                        <Scissors size={14} className="text-[#718C7C]" />
                        <p className="text-xs font-semibold text-[#52645A]">
                          Specialisations
                        </p>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-2">
                        {stylist.specialisations.map((service) => (
                          <span
                            key={service}
                            className="rounded-lg bg-[#F3F1EA] px-2.5 py-1.5 text-[10px] font-medium text-[#52645A]"
                          >
                            {service}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="surface-card-soft p-3">
                        <p className="text-[10px] text-[#87938B]">
                          Active assignments
                        </p>
                        <p className="mt-1 text-lg font-bold text-[#26372F]">
                          {workload}
                        </p>
                      </div>

                      <div className="surface-card-soft p-3">
                        <p className="text-[10px] text-[#87938B]">
                          Future assignments
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#26372F]">
                          {stylist.accepts_future_assignments
                            ? 'Accepting'
                            : 'Not accepting'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-[#E7E6DF] pt-4">
                      <label
                        htmlFor={`availability-${stylist.id}`}
                        className="mb-2 block text-xs font-semibold text-[#52645A]"
                      >
                        Change availability
                      </label>

                      <select
                        id={`availability-${stylist.id}`}
                        value={stylist.availability}
                        disabled={updatingId === stylist.id}
                        onChange={(e) =>
                          changeAvailability(
                            stylist,
                            e.target.value as Availability
                          )
                        }
                        className="form-input"
                      >
                        <option value="available">Available</option>
                        <option value="busy">Busy</option>
                        <option value="paused">Paused</option>
                        <option value="unavailable">Unavailable</option>
                      </select>

                      {updatingId === stylist.id && (
                        <p className="mt-2 text-[11px] text-[#87938B]">
                          Updating availability...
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

export default StylistsPage
