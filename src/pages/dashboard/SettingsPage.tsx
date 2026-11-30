
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  Building2,
  MapPin,
  Phone,
  Clock3,
  Save,
  RefreshCw,
  UserRound,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Power,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import DashboardLayout from '../../components/layout/DashboardLayout'

type SalonSettings = {
  id: string
  name: string
  description: string | null
  address: string | null
  phone: string | null
  opening_hours: string | null
  is_accepting_queue: boolean
}

function SettingsPage() {
  const [salon, setSalon] = useState<SalonSettings | null>(null)
  const [userEmail, setUserEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    checkSession()
  }, [])

  async function checkSession() {
    const { data, error: sessionError } = await supabase.auth.getSession()

    if (sessionError || !data.session) {
      setLoading(false)
      return
    }

    setUserEmail(data.session.user.email ?? '')
    await loadSettings()
  }

  async function loadSettings() {
    setLoading(true)
    setError('')

    try {
      const { data, error: salonError } = await supabase
        .from('salons')
        .select(
          'id, name, description, address, phone, opening_hours, is_accepting_queue'
        )
        .limit(1)
        .single()

      if (salonError) throw salonError

      setSalon(data)
    } catch (err) {
      console.error('Error loading salon settings:', err)
      setError('Could not load salon settings. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function updateField(field: keyof SalonSettings, value: string | boolean) {
    setSalon((current) =>
      current ? { ...current, [field]: value } : current
    )
    setSuccess('')
    setError('')
  }

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!salon) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const { error: updateError } = await supabase
        .from('salons')
        .update({
          name: salon.name.trim(),
          description: salon.description?.trim() || null,
          address: salon.address?.trim() || null,
          phone: salon.phone?.trim() || null,
          opening_hours: salon.opening_hours?.trim() || null,
          is_accepting_queue: salon.is_accepting_queue,
        })
        .eq('id', salon.id)

      if (updateError) throw updateError

      setSuccess('Your salon settings have been saved successfully.')
    } catch (err) {
      console.error('Error saving salon settings:', err)

      setError(
        'We could not save your changes. Supabase may not yet allow staff to update salon settings. Check the database permissions, then try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#718078]">
        Loading settings...
      </div>
    )
  }

  if (!userEmail) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <DashboardLayout
      userEmail={userEmail}
      onLogout={handleLogout}
      title="Settings"
      description="Manage your salon information and queue availability."
      actions={
        <button
          onClick={loadSettings}
          className="secondary-button"
          disabled={loading}
        >
          <RefreshCw size={14} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      <div className="max-w-4xl space-y-6">

        {/* Messages */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-[#EBCFCA] bg-[#F7EAE8] p-4 text-sm text-[#B65F58]">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-[#C9DCCF] bg-[#E5EEE7] p-4 text-sm text-[#4E8062]">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        {salon && (
          <form onSubmit={saveSettings} className="space-y-6">

            {/* Salon information */}
            <section className="surface-card p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EEE9] text-[#31594B]">
                  <Building2 size={19} />
                </div>
                <div>
                  <h2 className="section-title">Salon information</h2>
                  <p className="mt-1 text-xs text-[#718078]">
                    Update the details customers see when visiting your salon.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#526B5D]">
                    Salon name
                  </label>
                  <input
                    value={salon.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    className="form-input"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#526B5D]">
                    Phone number
                  </label>
                  <div className="relative">
                    <Phone
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA49D]"
                    />
                    <input
                      value={salon.phone ?? ''}
                      onChange={(e) => updateField('phone', e.target.value)}
                      className="form-input pl-9 search-input"
                      placeholder="+234..."
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-semibold text-[#526B5D]">
                    Salon description
                  </label>
                  <textarea
                    value={salon.description ?? ''}
                    onChange={(e) =>
                      updateField('description', e.target.value)
                    }
                    className="form-input min-h-[85px] resize-y"
                    placeholder="Tell customers about your salon..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-semibold text-[#526B5D]">
                    <MapPin size={13} className="mr-1 inline" />
                    Salon address
                  </label>
                  <input
                    value={salon.address ?? ''}
                    onChange={(e) => updateField('address', e.target.value)}
                    className="form-input"
                    placeholder="Enter salon address"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-semibold text-[#526B5D]">
                    <Clock3 size={13} className="mr-1 inline" />
                    Opening hours
                  </label>
                  <input
                    value={salon.opening_hours ?? ''}
                    onChange={(e) =>
                      updateField('opening_hours', e.target.value)
                    }
                    className="form-input"
                    placeholder="e.g. Monday - Saturday, 9 AM - 7 PM"
                  />
                  <p className="mt-2 text-[11px] text-[#9AA49D]">
                    Enter your opening hours in a format customers can easily understand.
                  </p>
                </div>
              </div>
            </section>

            {/* Queue availability */}
            <section className="surface-card p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EEE9] text-[#31594B]">
                  <Power size={19} />
                </div>
                <div>
                  <h2 className="section-title">Queue availability</h2>
                  <p className="mt-1 text-xs text-[#718078]">
                    Control whether new customers can join your queue.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-[#E7E6DF] bg-[#F8F8F4] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#26372F]">
                    Accept new customers
                  </p>
                  <p className="mt-1 max-w-lg text-xs leading-5 text-[#718078]">
                    When enabled, customers can register through your salon page.
                    When disabled, new queue registrations are blocked.
                  </p>
                </div>                                    
                  <button
                    type="button"
                    role="switch"
                    aria-checked={salon.is_accepting_queue}
                    onClick={() =>
                      updateField(
                        'is_accepting_queue',
                        !salon.is_accepting_queue
                      )
                    }
                    className={`relative flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      salon.is_accepting_queue
                        ? 'bg-[#31594B]'
                        : 'bg-[#C9CEC9]'
                    }`}
                    aria-label="Toggle queue availability"
                  >
                    <span
                      className={`absolute left-1 h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        salon.is_accepting_queue
                          ? 'translate-x-[22px]'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>

              </div>

              <div className="mt-3 flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    salon.is_accepting_queue
                      ? 'bg-[#4E8062]'
                      : 'bg-[#B65F58]'
                  }`}
                />
                <p className="text-xs font-medium text-[#718078]">
                  {salon.is_accepting_queue
                    ? 'Your salon is currently accepting customers.'
                    : 'Your salon is not currently accepting new customers.'}
                </p>
              </div>
            </section>

            {/* Account information */}
            <section className="surface-card p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EEE9] text-[#31594B]">
                  <UserRound size={19} />
                </div>
                <div>
                  <h2 className="section-title">Account</h2>
                  <p className="mt-1 text-xs text-[#718078]">
                    Your currently signed-in staff account.
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-[#E7E6DF] bg-[#F8F8F4] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9AA49D]">
                  Signed in as
                </p>
                <p className="mt-2 break-all text-sm font-semibold text-[#26372F]">
                  {userEmail}
                </p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="secondary-button mt-4"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </section>

            {/* Save */}
            <div className="flex justify-end pb-4">
              <button
                type="submit"
                disabled={saving}
                className="primary-button"
              >
                <Save size={15} />
                {saving ? 'Saving changes...' : 'Save changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  )
}

export default SettingsPage
