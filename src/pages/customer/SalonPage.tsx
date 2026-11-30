
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Clock,
  MapPin,
  Scissors,
  X,
  CheckCircle,
  Sparkles,
  Heart
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNavigate } from 'react-router-dom'

interface Salon {
  id: string
  name: string
  description: string
  address: string
  opening_hours: string
  is_accepting_queue: boolean
}

interface Service {
  id: string
  name: string
  description: string
  duration_minutes: number
  price: number | string
}

interface Stylist {
  id: string
  name: string
  specialisations: string[]
  availability: string
  accepts_future_assignments: boolean
}

interface Ticket {
  ticket_number: number
  tracking_token: string
}

function SalonPage() {
  const [salon, setSalon] = useState<Salon | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [stylists, setStylists] = useState<Stylist[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [preferredStylistId, setPreferredStylistId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [ticket, setTicket] = useState<Ticket | null>(null)

  const navigate = useNavigate()

  useEffect(() => {
    async function fetchSalonData() {
      try {
        const { data: salonData, error: salonError } = await supabase
          .from('salons')
          .select('*')
          .eq('name', 'Studio Arc')
          .single()

        if (salonError) throw salonError

        setSalon(salonData)

        const { data: serviceData, error: serviceError } = await supabase
          .from('services')
          .select('*')
          .eq('salon_id', salonData.id)
          .eq('is_active', true)
          .order('name')

        if (serviceError) throw serviceError

        setServices(serviceData ?? [])

        const { data: stylistData, error: stylistError } = await supabase
          .from('stylists')
          .select(
            'id, name, specialisations, availability, accepts_future_assignments'
          )
          .eq('salon_id', salonData.id)

        if (stylistError) throw stylistError

        setStylists(stylistData ?? [])
      } catch (err) {
        console.error(err)
        setError('Unable to load salon information. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchSalonData()
  }, [])

  const availableStylists = stylists.filter(
    (stylist) =>
      selectedService &&
      stylist.specialisations.includes(selectedService.name) &&
      stylist.availability !== 'unavailable' &&
      stylist.accepts_future_assignments
  )

  async function handleJoinQueue(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!salon || !selectedService) return

    setSubmitting(true)
    setFormError('')

    try {
      const { data, error: queueError } = await supabase.rpc(
        'join_salon_queue',
        {
          p_salon_id: salon.id,
          p_service_id: selectedService.id,
          p_customer_name: customerName,
          p_preferred_stylist_id: preferredStylistId || null
        }
      )

      if (queueError) throw queueError

      const newTicket = data?.[0]

      if (!newTicket) {
        throw new Error('Your ticket could not be created. Please try again.')
      }

      setTicket(newTicket)
    } catch (err) {
      console.error(err)
      setFormError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  function closeRegistration() {
    setSelectedService(null)
    setCustomerName('')
    setPreferredStylistId('')
    setFormError('')
    setTicket(null)
  }

  const formatPrice = (price: number | string) =>
    `₦${Number(price).toLocaleString('en-NG')}`

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F7F2] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#DCE5D9] border-t-[#315B45] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#647568] mt-4">
            Preparing your Studio Arc experience...
          </p>
        </div>
      </div>
    )
  }

  if (error || !salon) {
    return (
      <div className="min-h-screen bg-[#F7F7F2] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E7E9E1] rounded-2xl p-8 text-center max-w-md">
          <p className="text-red-600 font-medium">
            {error || 'Salon not found.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-[#F7F7F2] text-[#263B2F]">
      {/* Navigation */}
      <nav className="bg-[#F7F7F2] border-b border-[#E8E9E1]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="#" className="flex items-center gap-3">
            <div className="bg-[#315B45] p-2 rounded-xl">
              <Scissors className="text-white" size={19} />
            </div>

            <div>
              <span className="text-lg font-bold tracking-tight text-[#263B2F]">
                QueueLess
              </span>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#849184]">
                Smart queues. Better service.
              </p>
            </div>
          </a>

          <a
            href="#services"
            className="text-sm font-semibold text-[#315B45] hover:text-[#203F2F] transition"
          >
            Explore services
          </a>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-10 md:pt-14 pb-12">
        <div className="relative overflow-hidden rounded-[28px] bg-[#294B38] text-white">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute -right-20 -top-32 w-96 h-96 rounded-full border border-[#DCE8D7]" />
            <div className="absolute -right-8 -top-20 w-72 h-72 rounded-full border border-[#DCE8D7]" />
            <div className="absolute right-20 -bottom-48 w-96 h-96 rounded-full border border-[#DCE8D7]" />
          </div>

          <div className="relative grid md:grid-cols-[1.4fr_0.8fr] gap-10 items-center p-8 md:p-14">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-medium text-[#E1EBDD]">
                <Sparkles size={14} />
                Your time, beautifully managed
              </div>

              <p className="text-[#C7D9C5] text-xs font-semibold uppercase tracking-[0.2em] mt-8">
                Welcome to
              </p>

              <h1 className="text-4xl md:text-6xl font-semibold tracking-tight mt-3">
                {salon.name}
              </h1>

              <p className="text-[#E0E9DE] text-base md:text-lg leading-relaxed mt-5 max-w-lg">
                {salon.description}
              </p>

              <a
                href="#services"
                className="inline-flex items-center justify-center gap-2 bg-[#E7EBDD] hover:bg-white text-[#294B38] px-6 py-3 rounded-xl mt-8 text-sm font-semibold transition"
              >
                Explore our services
                <ArrowRight size={17} />
              </a>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-2xl p-6 backdrop-blur-sm">
              <div className="flex items-center gap-3 pb-5 border-b border-white/15">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <MapPin size={19} className="text-[#DCE8D7]" />
                </div>
                <div>
                  <p className="text-xs text-[#C7D9C5]">Find us</p>
                  <p className="text-sm font-medium mt-1">{salon.address}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-5">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <Clock size={19} className="text-[#DCE8D7]" />
                </div>
                <div>
                  <p className="text-xs text-[#C7D9C5]">Opening hours</p>
                  <p className="text-sm font-medium mt-1">
                    {salon.opening_hours}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-white/15">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      salon.is_accepting_queue
                        ? 'bg-[#A9D6A6]'
                        : 'bg-[#E9B78D]'
                    }`}
                  />
                  <span className="text-sm text-[#E0E9DE]">
                    {salon.is_accepting_queue
                      ? 'Currently accepting customers'
                      : 'Queue registration is temporarily closed'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="max-w-6xl mx-auto px-6 pb-20">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
          <div>
            <p className="text-[#718C70] text-xs font-bold uppercase tracking-[0.18em]">
              The Studio Arc experience
            </p>

            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-[#263B2F] mt-2">
              Find your next service.
            </h2>

            <p className="text-[#7C897D] text-sm mt-3">
              Choose your service and join our queue in just a few steps.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#71806F]">
            <Heart size={16} />
            <span>Made with care, just for you</span>
          </div>
        </div>

        {!salon.is_accepting_queue && (
          <div className="mb-6 rounded-xl bg-[#F8F0E4] border border-[#E9D8B8] p-4 text-sm text-[#8A6534]">
            We're not accepting new queue entries right now. Please check back
            later.
          </div>
        )}

        {services.length === 0 ? (
          <div className="bg-white border border-[#E7E9E1] rounded-2xl p-8 text-center">
            <p className="text-[#71806F] text-sm">
              There are no services available at the moment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((service) => (
              <article
                key={service.id}
                className="group bg-white border border-[#E7E9E1] rounded-2xl p-5 hover:border-[#B9CBB7] hover:shadow-[0_8px_28px_rgba(42,72,49,0.07)] transition-all duration-200 flex flex-col"
              >
                <div className="w-11 h-11 rounded-xl bg-[#EDF2E9] text-[#456B4F] flex items-center justify-center group-hover:bg-[#E1EBDD] transition">
                  <Scissors size={20} />
                </div>

                <h3 className="font-semibold text-base text-[#2D4333] mt-5">
                  {service.name}
                </h3>

                <p className="text-[#879187] text-sm leading-relaxed mt-2 flex-1">
                  {service.description}
                </p>

                <div className="flex items-center justify-between mt-5 pt-4 border-t border-[#EEF0E9]">
                  <div>
                    <p className="font-bold text-[#315B45]">
                      {formatPrice(service.price)}
                    </p>
                    <p className="text-xs text-[#929B91] mt-1 flex items-center gap-1">
                      <Clock size={12} />
                      {service.duration_minutes} minutes
                    </p>
                  </div>

                  <span className="text-xs font-medium text-[#718C70] bg-[#F0F4ED] px-2.5 py-1 rounded-full">
                    Available
                  </span>
                </div>

                <button
                  onClick={() => setSelectedService(service)}
                  disabled={!salon.is_accepting_queue}
                  className="w-full mt-5 flex items-center justify-center gap-2 bg-[#315B45] hover:bg-[#244633] disabled:bg-[#D5DCD2] disabled:text-[#8B9589] disabled:cursor-not-allowed text-white text-sm font-semibold py-3 rounded-xl transition"
                >
                  Join queue
                  <ArrowRight size={16} />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Registration Modal */}
      {selectedService && (
        <div className="fixed inset-0 z-50 bg-[#17251C]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FDFDF9] w-full max-w-md rounded-2xl p-6 md:p-7 relative max-h-[90vh] overflow-y-auto shadow-2xl">
            <button
              onClick={closeRegistration}
              className="absolute top-5 right-5 text-[#8B968A] hover:text-[#315B45] transition"
              aria-label="Close"
            >
              <X size={21} />
            </button>

            {!ticket ? (
              <>
                <div className="w-11 h-11 rounded-xl bg-[#EDF2E9] text-[#456B4F] flex items-center justify-center">
                  <Scissors size={20} />
                </div>

                <p className="text-[#718C70] text-xs font-bold uppercase tracking-[0.16em] mt-5">
                  Join the queue
                </p>

                <h2 className="text-2xl font-semibold text-[#263B2F] mt-2">
                  Almost there!
                </h2>

                <p className="text-[#879187] text-sm mt-2">
                  You're joining the queue for:
                </p>

                <div className="bg-[#EDF2E9] border border-[#E0E9DC] rounded-xl p-4 mt-5">
                  <p className="font-semibold text-[#2D4333]">
                    {selectedService.name}
                  </p>
                  <p className="text-sm text-[#71806F] mt-1">
                    {selectedService.duration_minutes} minutes ·{' '}
                    {formatPrice(selectedService.price)}
                  </p>
                </div>

                <form onSubmit={handleJoinQueue} className="mt-6 space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-[#354A39] mb-2">
                      Your name
                    </label>

                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full border border-[#DCE2D8] rounded-xl px-4 py-3 text-sm text-[#263B2F] bg-white outline-none focus:border-[#719174] focus:ring-2 focus:ring-[#E6EEE2] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#354A39] mb-2">
                      Preferred stylist
                      <span className="font-normal text-[#929B91]">
                        {' '}
                        (optional)
                      </span>
                    </label>

                    <select
                      value={preferredStylistId}
                      onChange={(e) => setPreferredStylistId(e.target.value)}
                      className="w-full border border-[#DCE2D8] rounded-xl px-4 py-3 text-sm text-[#263B2F] bg-white outline-none focus:border-[#719174] focus:ring-2 focus:ring-[#E6EEE2] transition"
                    >
                      <option value="">No preference</option>

                      {availableStylists.map((stylist) => (
                        <option key={stylist.id} value={stylist.id}>
                          {stylist.name}
                          {stylist.availability === 'busy'
                            ? ' (Currently busy)'
                            : ''}
                        </option>
                      ))}
                    </select>

                    {availableStylists.length === 0 && (
                      <p className="text-xs text-[#929B91] mt-2 leading-relaxed">
                        No eligible stylists are currently available for this
                        service. You can still join without a preference.
                      </p>
                    )}
                  </div>

                  {formError && (
                    <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !customerName.trim()}
                    className="w-full bg-[#315B45] hover:bg-[#244633] disabled:bg-[#D5DCD2] text-white font-semibold text-sm py-3.5 rounded-xl transition"
                  >
                    {submitting ? 'Joining queue...' : 'Confirm and join queue'}
                  </button>

                  <p className="text-xs text-center text-[#9AA397]">
                    Your queue ticket will be generated automatically.
                  </p>
                </form>
              </>
            ) : (
              <div className="text-center py-5">
                <div className="w-16 h-16 rounded-full bg-[#E8F1E5] text-[#47734F] flex items-center justify-center mx-auto">
                  <CheckCircle size={34} />
                </div>

                <p className="text-[#628766] font-semibold text-sm mt-5">
                  Successfully joined!
                </p>

                <h2 className="text-2xl font-semibold text-[#263B2F] mt-2">
                  You're in the queue.
                </h2>

                <p className="text-[#879187] text-sm mt-2">
                  Thank you, {customerName || 'customer'}. Your ticket number
                  is:
                </p>

                <div className="bg-[#EDF2E9] border border-[#E0E9DC] rounded-2xl p-6 mt-6">
                  <p className="text-sm text-[#71806F]">Your ticket</p>
                  <p className="text-5xl font-bold text-[#315B45] mt-2">
                    #{ticket.ticket_number}
                  </p>
                  <p className="text-sm font-medium text-[#354A39] mt-3">
                    {selectedService.name}
                  </p>
                </div>

                <p className="text-xs text-[#929B91] mt-5 leading-relaxed">
                  Your ticket is ready. You can now follow your queue position
                  and service status in real time.
                </p>

                <button
                  onClick={() => navigate(`/track/${ticket.tracking_token}`)}
                  className="w-full mt-6 bg-[#315B45] hover:bg-[#244633] text-white font-semibold text-sm py-3.5 rounded-xl transition flex items-center justify-center gap-2"
                >
                  Track my queue
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-[#E5E8DF] py-7 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Scissors size={15} className="text-[#718C70]" />
            <span className="text-sm font-semibold text-[#526653]">
              QueueLess
            </span>
          </div>

          <p className="text-xs text-[#929B91]">
            Powered by QueueLess · Smart queues. Better service.
          </p>
        </div>
      </footer>
    </main>
  )
}

export default SalonPage
