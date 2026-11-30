
import { useCallback, useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Scissors,
  Clock,
  Users,
  CheckCircle,
  RefreshCw,
  ArrowLeft,
  UserRound,
  Sparkles,
  Hourglass,
  XCircle,
  Copy,
  Check
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface Ticket {
  ticket_number: number
  customer_name: string
  service_name: string
  stylist_name: string | null
  status: string
  joined_at: string
  estimated_wait_minutes: number
  queue_position: number
}

function TrackingPage() {
  const { token } = useParams<{ token: string }>()

  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [linkCopied, setLinkCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const fetchTicket = useCallback(async () => {
    if (!token) {
      setError('Invalid tracking link.')
      setLoading(false)
      return
    }

    try {
      const { data, error: fetchError } = await supabase.rpc(
        'get_queue_ticket',
        { p_tracking_token: token }
      )

      if (fetchError) throw fetchError

      if (!data || data.length === 0) {
        setTicket(null)
        setError('We could not find a ticket with this tracking link.')
        return
      }

      setTicket(data[0] as Ticket)
      setError('')
      setLastUpdated(new Date())
    } catch (err) {
      console.error(err)
      setError('Unable to retrieve your ticket. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchTicket()

    const interval = setInterval(fetchTicket, 10000)

    return () => clearInterval(interval)
  }, [fetchTicket])

  async function copyTrackingLink() {
  setCopyError('')

  try {
    // Try the modern clipboard API first
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(window.location.href)
    } else {
      // Fallback for local network HTTP connections
      const textArea = document.createElement('textarea')

      textArea.value = window.location.href
      textArea.style.position = 'fixed'
      textArea.style.opacity = '0'

      document.body.appendChild(textArea)

      textArea.focus()
      textArea.select()

      const successful = document.execCommand('copy')

      document.body.removeChild(textArea)

      if (!successful) {
        throw new Error('Copy command was unsuccessful.')
      }
    }

    setLinkCopied(true)

    setTimeout(() => {
      setLinkCopied(false)
    }, 2500)
  } catch (err) {
    console.error('Unable to copy tracking link:', err)
    setCopyError('Unable to copy automatically. Please copy the page URL manually.')
  }
}

  const readableStatus = (status: string) => {
    const labels: Record<string, string> = {
      waiting: 'Waiting',
      assigned: 'Stylist assigned',
      in_service: 'In service',
      completed: 'Completed',
      cancelled: 'Cancelled'
    }

    return labels[status] ?? status
  }

  const statusStyles = (status: string) => {
    const styles: Record<string, string> = {
      waiting: 'bg-[#F7F0DF] text-[#94733A]',
      assigned: 'bg-[#E9EFE4] text-[#55734F]',
      in_service: 'bg-[#E4EEE5] text-[#315B45]',
      completed: 'bg-[#E4F0E5] text-[#3F754A]',
      cancelled: 'bg-[#F8E9E6] text-[#A65D50]'
    }

    return styles[status] ?? 'bg-[#EEF0E9] text-[#71806F]'
  }

  const statusDescription = (status: string) => {
    const descriptions: Record<string, string> = {
      waiting: 'You are in line. We will let you know when your stylist is ready.',
      assigned: 'A stylist has been assigned to your service.',
      in_service: 'Your service is now in progress. Enjoy your experience!',
      completed: 'Your service is complete. Thank you for visiting us!',
      cancelled: 'This queue entry has been cancelled.'
    }

    return descriptions[status] ?? 'Your queue information is being updated.'
  }

  const StatusIcon = ({ status }: { status: string }) => {
    if (status === 'completed') return <CheckCircle size={15} />
    if (status === 'cancelled') return <XCircle size={15} />
    if (status === 'in_service') return <Scissors size={15} />
    if (status === 'assigned') return <UserRound size={15} />
    return <Hourglass size={15} />
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F7F2] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#DCE5D9] border-t-[#315B45] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#71806F] mt-4">
            Retrieving your queue ticket...
          </p>
        </div>
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-[#F7F7F2] p-6">
        <div className="bg-white rounded-2xl border border-[#E7E9E1] p-8 max-w-md w-full text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#EDF2E9] text-[#456B4F] flex items-center justify-center mx-auto">
            <Scissors size={27} />
          </div>

          <h1 className="text-xl font-semibold text-[#263B2F] mt-5">
            Ticket unavailable
          </h1>

          <p className="text-sm text-[#879187] mt-2 leading-relaxed">
            {error}
          </p>

          <button
            onClick={fetchTicket}
            className="mt-6 bg-[#315B45] hover:bg-[#244633] text-white px-5 py-3 rounded-xl text-sm font-semibold transition"
          >
            Try again
          </button>

          <div className="mt-4">
            <Link
              to="/salon/studio-arc"
              className="text-sm text-[#718C70] hover:text-[#315B45]"
            >
              Return to Studio Arc
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#F7F7F2] text-[#263B2F]">
      {/* Navigation */}
      <nav className="border-b border-[#E8E9E1]">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/salon/studio-arc" className="flex items-center gap-3">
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
          </Link>

          <span className="text-xs text-[#879187] hidden sm:block">
            Studio Arc
          </span>
        </div>
      </nav>

      <section className="max-w-2xl mx-auto px-6 py-9 md:py-12">
        <Link
          to="/salon/studio-arc"
          className="inline-flex items-center gap-2 text-sm text-[#71806F] hover:text-[#315B45] transition"
        >
          <ArrowLeft size={16} />
          Back to Studio Arc
        </Link>

        {/* Page heading */}
        <div className="mt-8">
          <p className="text-[#718C70] text-xs font-bold uppercase tracking-[0.18em]">
            Your Studio Arc visit
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
            <h1 className="text-3xl font-semibold tracking-tight text-[#263B2F]">
              Your queue ticket
            </h1>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${statusStyles(ticket.status)}`}
            >
              <StatusIcon status={ticket.status} />
              {readableStatus(ticket.status)}
            </span>
          </div>

          <p className="text-[#879187] text-sm mt-2">
            Hi, {ticket.customer_name}. Here's the latest on your visit.
          </p>
        </div>

        {/* Ticket number */}
        <div className="relative overflow-hidden bg-[#294B38] rounded-2xl p-7 md:p-9 mt-7 text-center text-white">
          <div className="absolute -right-12 -top-16 w-48 h-48 rounded-full border border-white/10" />
          <div className="absolute -right-5 -top-9 w-32 h-32 rounded-full border border-white/10" />

          <div className="relative">
            <div className="inline-flex items-center gap-2 text-[#D1E0CE] text-xs font-semibold uppercase tracking-[0.18em]">
              <Sparkles size={14} />
              Your ticket number
            </div>

            <p className="text-6xl md:text-7xl font-bold tracking-tight mt-4">
              #{ticket.ticket_number}
            </p>

            <p className="text-[#D1E0CE] text-sm mt-4">
              Keep this page open to follow your queue.
            </p>
          </div>
        </div>


        {/* Copy tracking link */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-[#E7E9E1] rounded-2xl p-4">
          <div className="text-center sm:text-left">
            <p className="text-sm font-semibold text-[#354A39]">
              Keep your tracking link
            </p>
            <p className="text-xs text-[#879187] mt-1">
              Save or share your link to check your queue later.
            </p>
          </div>

          <button
            type="button"
            onClick={copyTrackingLink}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              linkCopied
                ? 'bg-[#E4F0E5] text-[#3F754A]'
                : 'bg-[#315B45] hover:bg-[#244633] text-white'
            }`}
          >
            {linkCopied ? (
              <>
                <Check size={15} />
                Link copied!
              </>
            ) : (
              <>
                <Copy size={15} />
                Copy tracking link
              </>
            )}
          </button>
          {copyError && (
          <p className="text-xs text-red-600 mt-2">
            {copyError}
          </p>
        )}
        </div>

        {/* Status message */}
        <div className="bg-white border border-[#E7E9E1] rounded-2xl p-5 mt-5 flex items-start gap-3">
          <div className="w-9 h-9 shrink-0 rounded-xl bg-[#EDF2E9] text-[#456B4F] flex items-center justify-center">
            <StatusIcon status={ticket.status} />
          </div>

          <div>
            <p className="text-sm font-semibold text-[#354A39]">
              {readableStatus(ticket.status)}
            </p>
            <p className="text-sm text-[#879187] mt-1 leading-relaxed">
              {statusDescription(ticket.status)}
            </p>
          </div>
        </div>

        {/* Queue information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
          <div className="bg-white border border-[#E7E9E1] rounded-2xl p-5">
            <div className="flex items-center gap-2 text-[#879187]">
              <Users size={17} />
              <span className="text-sm">Queue position</span>
            </div>

            <p className="text-2xl font-bold text-[#315B45] mt-3">
              {ticket.status === 'waiting'
                ? `#${ticket.queue_position}`
                : '—'}
            </p>

            <p className="text-xs text-[#929B91] mt-1">
              {ticket.status === 'waiting'
                ? 'Your place in line'
                : 'Your queue status has changed'}
            </p>
          </div>

          <div className="bg-white border border-[#E7E9E1] rounded-2xl p-5">
            <div className="flex items-center gap-2 text-[#879187]">
              <Clock size={17} />
              <span className="text-sm">Estimated wait</span>
            </div>

            <p className="text-2xl font-bold text-[#315B45] mt-3">
              {ticket.status === 'waiting'
                ? ticket.estimated_wait_minutes === 0
                  ? "You're next"
                  : `${ticket.estimated_wait_minutes} min`
                : '—'}
            </p>

            <p className="text-xs text-[#929B91] mt-1">
              Approximate wait based on queue and stylist capacity
            </p>
          </div>
        </div>

        {/* Booking details */}
        <div className="bg-white border border-[#E7E9E1] rounded-2xl p-6 mt-5">
          <h2 className="font-semibold text-[#354A39] text-base mb-5">
            Booking details
          </h2>

          <div className="space-y-4">
            <div className="flex justify-between items-start gap-4">
              <span className="text-[#879187] text-sm">Service</span>
              <span className="font-semibold text-sm text-[#354A39] text-right">
                {ticket.service_name}
              </span>
            </div>

            <div className="flex justify-between items-start gap-4">
              <span className="text-[#879187] text-sm">Stylist</span>
              <span className="font-semibold text-sm text-[#354A39] text-right">
                {ticket.stylist_name || 'Not assigned yet'}
              </span>
            </div>

            <div className="flex justify-between items-start gap-4">
              <span className="text-[#879187] text-sm">Joined</span>
              <span className="font-semibold text-sm text-[#354A39] text-right">
                {new Date(ticket.joined_at).toLocaleTimeString('en-NG', {
                  hour: 'numeric',
                  minute: '2-digit'
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Automatic updates */}
        <div className="bg-[#EDF2E9] border border-[#DFE8DA] rounded-2xl p-5 mt-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-white text-[#55734F] flex items-center justify-center">
              <RefreshCw size={17} />
            </div>

            <div className="min-w-0">
              <p className="font-semibold text-[#354A39] text-sm">
                Your queue updates automatically
              </p>

              <p className="text-[#71806F] text-sm mt-1 leading-relaxed">
                This page checks for updates every 10 seconds. You don't need
                to refresh it manually.
              </p>

              {lastUpdated && (
                <p className="text-xs text-[#879187] mt-3">
                  Last updated:{' '}
                  {lastUpdated.toLocaleTimeString('en-NG', {
                    hour: 'numeric',
                    minute: '2-digit',
                    second: '2-digit'
                  })}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Completed message */}
        {ticket.status === 'completed' && (
          <div className="bg-[#E8F1E5] border border-[#D7E6D3] rounded-2xl p-5 mt-5 flex items-start gap-3">
            <CheckCircle className="text-[#47734F] shrink-0 mt-0.5" size={20} />

            <div>
              <p className="text-[#315B45] text-sm font-semibold">
                Your service is complete!
              </p>
              <p className="text-[#66836A] text-sm mt-1 leading-relaxed">
                Thank you for visiting Studio Arc. We hope you enjoyed your
                experience!
              </p>
            </div>
          </div>
        )}

        {/* Cancelled message */}
        {ticket.status === 'cancelled' && (
          <div className="bg-[#F8EDEA] border border-[#EEDBD6] rounded-2xl p-5 mt-5 flex items-start gap-3">
            <XCircle className="text-[#A65D50] shrink-0 mt-0.5" size={20} />

            <div>
              <p className="text-[#925348] text-sm font-semibold">
                This queue entry has been cancelled.
              </p>
              <p className="text-[#A2766E] text-sm mt-1 leading-relaxed">
                Please contact the salon if you need assistance.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5E8DF] py-7 px-6">
        <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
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

export default TrackingPage
