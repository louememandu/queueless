
import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  Clock3,
  Scissors,
  Search,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Layers3,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import DashboardLayout from '../../components/layout/DashboardLayout'

type Service = {
  id: string
  salon_id: string
  name: string
  description: string | null
  duration_minutes: number
  price: number
  is_active: boolean
}

function ServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [salonId, setSalonId] = useState('')
  const [loading, setLoading] = useState(true)
  const [userEmail, setUserEmail] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [error, setError] = useState('')

  useEffect(() => {
    checkSession()
  }, [])

  async function checkSession() {
    const { data } = await supabase.auth.getSession()

    if (!data.session) {
      setLoading(false)
      return
    }

    setUserEmail(data.session.user.email ?? '')
    await loadServices()
  }

  async function loadServices() {
    setLoading(true)
    setError('')

    try {
      const { data: salon, error: salonError } = await supabase
        .from('salons')
        .select('id')
        .limit(1)
        .single()

      if (salonError) throw salonError

      setSalonId(salon.id)

      const { data, error: servicesError } = await supabase
        .from('services')
        .select('*')
        .eq('salon_id', salon.id)
        .order('name')

      if (servicesError) throw servicesError

      setServices(data ?? [])
    } catch (err) {
      console.error('Error loading services:', err)
      setError('We could not load the salon services. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!salonId) return

    const interval = setInterval(() => {
      loadServices()
    }, 30000)

    return () => clearInterval(interval)
  }, [salonId])

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesSearch =
        service.name.toLowerCase().includes(search.toLowerCase()) ||
        (service.description ?? '').toLowerCase().includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && service.is_active) ||
        (statusFilter === 'inactive' && !service.is_active)

      return matchesSearch && matchesStatus
    })
  }, [services, search, statusFilter])

  const activeCount = services.filter((service) => service.is_active).length
  const inactiveCount = services.length - activeCount

  function formatPrice(price: number) {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(price)
  }

  function formatDuration(minutes: number) {
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60

    if (hours === 0) return `${minutes} min`
    if (remainingMinutes === 0) return `${hours} hr`

    return `${hours} hr ${remainingMinutes} min`
  }

  if (loading && services.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#718078]">
        Loading services...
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
      title="Services"
      description="View the treatments and services offered at Studio Arc."
      actions={
        <button onClick={loadServices} className="secondary-button">
          <RefreshCw size={14} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      <div className="space-y-6">

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="surface-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#718078]">Total services</p>
              <div className="rounded-lg bg-[#E8EEE9] p-2 text-[#31594B]">
                <Layers3 size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#26372F]">
              {services.length}
            </p>
            <p className="mt-1 text-xs text-[#9AA49D]">Listed salon services</p>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#718078]">Active services</p>
              <div className="rounded-lg bg-[#E5EEE7] p-2 text-[#4E8062]">
                <CheckCircle2 size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#26372F]">
              {activeCount}
            </p>
            <p className="mt-1 text-xs text-[#9AA49D]">Available to customers</p>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#718078]">Inactive services</p>
              <div className="rounded-lg bg-[#F7EAE8] p-2 text-[#B65F58]">
                <XCircle size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#26372F]">
              {inactiveCount}
            </p>
            <p className="mt-1 text-xs text-[#9AA49D]">Currently unavailable</p>
          </div>
        </div>

        {/* Services list */}
        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="section-title">All services</h2>
              <p className="mt-1 text-xs text-[#718078]">
                Browse the services and their pricing.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA49D]"
              />
              <input
                type="text"
                placeholder="Search services..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input pl-9 search-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-5">
            {[
              { label: 'All services', value: 'all' },
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
            ].map((filter) => (
              <button
                key={filter.value}
                onClick={() => setStatusFilter(filter.value)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  statusFilter === filter.value
                    ? 'bg-[#31594B] text-white'
                    : 'bg-[#F3F1EA] text-[#718078] hover:bg-[#E8EEE9]'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-[#EBCFCA] bg-[#F7EAE8] p-3 text-sm text-[#B65F58]">
              {error}
            </div>
          )}

          {filteredServices.length === 0 ? (
            <div className="py-14 text-center">
              <Scissors size={28} className="mx-auto text-[#9AA49D]" />
              <p className="mt-3 text-sm font-semibold text-[#26372F]">
                No services found
              </p>
              <p className="mt-1 text-xs text-[#718078]">
                Try changing your search or filter.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredServices.map((service) => (
                <article
                  key={service.id}
                  className="rounded-xl border border-[#E7E6DF] bg-white p-4 transition hover:border-[#C5D3C9] hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8EEE9] text-[#31594B]">
                      <Sparkles size={18} />
                    </div>

                    <span
                      className={`status-badge ${
                        service.is_active
                          ? 'status-completed'
                          : 'status-cancelled'
                      }`}
                    >
                      {service.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <h3 className="mt-4 text-sm font-bold text-[#26372F]">
                    {service.name}
                  </h3>

                  <p className="mt-1 min-h-[36px] text-xs leading-5 text-[#718078]">
                    {service.description || 'No description available.'}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E7E6DF] pt-4">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-[#9AA49D]">
                        Price
                      </p>
                      <p className="mt-1 text-base font-bold text-[#31594B]">
                        {formatPrice(service.price)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-[#9AA49D]">
                        Duration
                      </p>
                      <p className="mt-1 flex items-center justify-end gap-1 text-xs font-semibold text-[#26372F]">
                        <Clock3 size={13} className="text-[#718078]" />
                        {formatDuration(service.duration_minutes)}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}

export default ServicesPage
