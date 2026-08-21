import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { AccountDetailPage } from '@/pages/AccountDetailPage'
import { AccountsPage } from '@/pages/AccountsPage'
import { AuditPage } from '@/pages/AuditPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { LoginPage } from '@/pages/LoginPage'
import { OnboardingPage } from '@/pages/OnboardingPage'
import { ProductionDetailPage } from '@/pages/ProductionDetailPage'
import { ProductionPage } from '@/pages/ProductionPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { ShippingDetailPage } from '@/pages/ShippingDetailPage'
import { ShippingPage } from '@/pages/ShippingPage'
import { StockDetailPage } from '@/pages/StockDetailPage'
import { StockPage } from '@/pages/StockPage'
import { TeamPage } from '@/pages/TeamPage'
import { WorkOrderDetailPage } from '@/pages/WorkOrderDetailPage'
import { WorkOrdersPage } from '@/pages/WorkOrdersPage'
import { GuestRoute, OwnerRoute, ProtectedRoute } from '@/routes/guards'

function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/giris" element={<LoginPage />} />
        <Route path="/kayit" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/is-emirleri" element={<WorkOrdersPage />} />
          <Route path="/is-emirleri/:id" element={<WorkOrderDetailPage />} />
          <Route path="/uretim" element={<ProductionPage />} />
          <Route path="/uretim/:id" element={<ProductionDetailPage />} />
          <Route path="/sevkiyat" element={<ShippingPage />} />
          <Route path="/sevkiyat/:id" element={<ShippingDetailPage />} />
          <Route path="/stok" element={<StockPage />} />
          <Route path="/stok/:id" element={<StockDetailPage />} />
          <Route path="/cari" element={<AccountsPage />} />
          <Route path="/cari/:id" element={<AccountDetailPage />} />
          <Route path="/rapor" element={<ReportsPage />} />
          <Route element={<OwnerRoute />}>
            <Route path="/denetim" element={<AuditPage />} />
            <Route path="/ekip" element={<TeamPage />} />
            <Route path="/ayarlar" element={<SettingsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="/roller" element={<Navigate to="/ekip" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
