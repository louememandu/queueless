
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import SalonPage from './pages/customer/SalonPage'
import TrackingPage from './pages/customer/TrackingPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import CustomerQueuePage from './pages/dashboard/CustomerQueuePage'
import StylistsPage from './pages/dashboard/StylistsPage'
import ServicesPage from './pages/dashboard/ServicesPage'
import ActivityPage from './pages/dashboard/ActivityPage'
import QRCodePage from './pages/dashboard/QRCodePage'
import SettingsPage from './pages/dashboard/SettingsPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/salon/studio-arc" replace />}
        />
        <Route path="/salon/studio-arc" element={<SalonPage />}
        />
        <Route path="/track/:token" element={<TrackingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/dashboard/queue" element={<CustomerQueuePage />}
        />
        <Route path="/dashboard/stylists" element={<StylistsPage />}
        />
        <Route path="/dashboard/services" element={<ServicesPage />} />
        <Route path="/dashboard/activity" element={<ActivityPage />} />
        <Route path="/dashboard/qr" element={<QRCodePage />} />
        <Route path="/dashboard/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
