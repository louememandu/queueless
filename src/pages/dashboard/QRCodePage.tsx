
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  QrCode,
  Download,
  Copy,
  Check,
  ExternalLink,
  Printer,
  Smartphone,
  MapPin,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from '../../lib/supabase'
import DashboardLayout from '../../components/layout/DashboardLayout'

function QRCodePage() {
  const [userEmail, setUserEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [salonName, setSalonName] = useState('Studio Arc')
  const [salonAddress, setSalonAddress] = useState('Victoria Island, Lagos')

  const joinUrl = `${window.location.origin}/salon/studio-arc`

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

    const { data: salon } = await supabase
      .from('salons')
      .select('name, address')
      .limit(1)
      .single()

    if (salon) {
      setSalonName(salon.name)
      setSalonAddress(salon.address ?? 'Salon location')
    }

    setLoading(false)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(joinUrl)
      setCopied(true)

      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch (error) {
      console.error('Could not copy link:', error)
      alert('Could not copy the link. Please copy it manually.')
    }
  }

 
function downloadQRCode() {
  const svg = document.querySelector(
    '#studio-arc-qr svg'
  ) as SVGSVGElement | null

  if (!svg) return

  const svgData = new XMLSerializer().serializeToString(svg)

  const svgBlob = new Blob(
    [svgData],
    { type: 'image/svg+xml;charset=utf-8' }
  )

  const svgUrl = URL.createObjectURL(svgBlob)
  const image = new Image()

  image.onload = () => {
    const canvas = document.createElement('canvas')
    const scale = 3

    canvas.width = 720 * scale
    canvas.height = 720 * scale

    const context = canvas.getContext('2d')

    if (!context) {
      URL.revokeObjectURL(svgUrl)
      return
    }

    // White background
    context.fillStyle = '#FFFFFF'
    context.fillRect(0, 0, canvas.width, canvas.height)

    // Draw the QR code
    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    )

    // Download as PNG
    canvas.toBlob((blob) => {
      if (!blob) {
        URL.revokeObjectURL(svgUrl)
        return
      }

      const pngUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = pngUrl
      link.download = 'studio-arc-qr-code.png'
      link.click()

      URL.revokeObjectURL(pngUrl)
      URL.revokeObjectURL(svgUrl)
    }, 'image/png')
  }

  image.onerror = () => {
    URL.revokeObjectURL(svgUrl)
    console.error('Unable to convert QR code to PNG.')
  }

  image.src = svgUrl
}


  function printQRCode() {
    window.print()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#718078]">
        Loading QR code...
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
      title="QR Codes"
      description="Help customers join your queue with a quick scan."
    >
      <div className="space-y-6">

        {/* Introduction */}
        <section>
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8EEE9] text-[#31594B]">
              <QrCode size={21} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#26372F]">
                Your salon's queue QR code
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-[#718078]">
                Customers can scan this code using their phone camera to
                access your salon page, choose a service, and join the queue.
              </p>
            </div>
          </div>
        </section>

        {/* Main QR section */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-5">

          {/* QR preview */}
          <section className="surface-card p-5 sm:p-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="section-title">Customer QR code</h2>
                <p className="mt-1 text-xs text-[#718078]">
                  Scan to join the Studio Arc queue.
                </p>
              </div>

              <span className="status-badge status-completed">
                <Check size={11} className="mr-1" />
                Active link
              </span>
            </div>

            <div className="mt-7 flex justify-center">
              <div
                id="studio-arc-qr"
                className="rounded-2xl border border-[#E7E6DF] bg-white p-5 sm:p-7"
              >
                <QRCodeSVG
                  value={joinUrl}
                  size={240}
                  level="H"
                  includeMargin={true}
                  bgColor="#FFFFFF"
                  fgColor="#244638"
                />
              </div>
            </div>

            <div className="mt-5 text-center">
              <h3 className="text-base font-bold tracking-tight text-[#26372F]">
                {salonName}
              </h3>
              <p className="mt-1 flex items-center justify-center gap-1 text-xs text-[#718078]">
                <MapPin size={12} />
                {salonAddress}
              </p>
              <p className="mt-3 text-[11px] text-[#9AA49D]">
                Scan with your phone camera to get started.
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={downloadQRCode}
                className="primary-button w-full"
              >
                <Download size={15} />
                Download QR code
              </button>

              <button
                onClick={printQRCode}
                className="secondary-button w-full print:hidden"
              >
                <Printer size={15} />
                Print QR code
              </button>
            </div>
          </section>

          {/* Instructions */}
          <div className="space-y-5">

            <section className="surface-card p-5">
              <h2 className="section-title">How it works</h2>

              <div className="mt-5 space-y-5">
                <div className="flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EEE9] text-[#31594B]">
                    <Smartphone size={17} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#26372F]">
                      1. Customer scans the code
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#718078]">
                      They use their phone camera to scan the QR code.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EEE9] text-[#31594B]">
                    <ExternalLink size={17} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#26372F]">
                      2. Your salon page opens
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#718078]">
                      They view your services and choose the one they want.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EEE9] text-[#31594B]">
                    <Check size={17} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#26372F]">
                      3. They join the queue
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#718078]">
                      They enter their details and receive a queue ticket.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Share link */}
            <section className="surface-card p-5">
              <h2 className="section-title">Share your queue link</h2>
              <p className="mt-1 text-xs leading-5 text-[#718078]">
                You can also share this link directly with customers.
              </p>

              <div className="mt-4 rounded-lg border border-[#E7E6DF] bg-[#F8F8F4] p-3">
                <p className="break-all text-xs leading-5 text-[#31594B]">
                  {joinUrl}
                </p>
              </div>

              <button
                onClick={copyLink}
                className="secondary-button mt-3 w-full"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? 'Copied!' : 'Copy queue link'}
              </button>
            </section>

            {/* Placement suggestion */}
            <section className="rounded-xl border border-[#DADDD5] bg-[#E8EEE9] p-5">
              <h3 className="text-sm font-bold text-[#31594B]">
                Where to display your QR code
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-5 text-[#526B5D]">
                <li>• At the salon reception desk</li>
                <li>• On mirrors and styling stations</li>
                <li>• At the salon entrance</li>
                <li>• On printed flyers and promotional materials</li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default QRCodePage
