import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Skeleton } from '@/components/ui/skeleton'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { GuestRoute, OwnerRoute, ProtectedRoute } from '@/routes/guards'

/**
 * Giriş ve kayıt açılışta gerekli olduğu için doğrudan yüklenir.
 * Geri kalan sayfalar rota bazında bölünür: imalathanede kullanılan
 * bağlantılar hızlı değil, ilk açılış hafif olmalı.
 */
const AccountDetailPage = lazy(() =>
  import('@/pages/AccountDetailPage').then((m) => ({
    default: m.AccountDetailPage,
  })),
)
const AccountsPage = lazy(() =>
  import('@/pages/AccountsPage').then((m) => ({ default: m.AccountsPage })),
)
const AuditPage = lazy(() =>
  import('@/pages/AuditPage').then((m) => ({ default: m.AuditPage })),
)
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const OnboardingPage = lazy(() =>
  import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
)
const ProductionDetailPage = lazy(() =>
  import('@/pages/ProductionDetailPage').then((m) => ({
    default: m.ProductionDetailPage,
  })),
)
const ProductionPage = lazy(() =>
  import('@/pages/ProductionPage').then((m) => ({ default: m.ProductionPage })),
)
const ReportsPage = lazy(() =>
  import('@/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })),
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
const ShippingDetailPage = lazy(() =>
  import('@/pages/ShippingDetailPage').then((m) => ({
    default: m.ShippingDetailPage,
  })),
)
const ShippingPage = lazy(() =>
  import('@/pages/ShippingPage').then((m) => ({ default: m.ShippingPage })),
)
const StockDetailPage = lazy(() =>
  import('@/pages/StockDetailPage').then((m) => ({
    default: m.StockDetailPage,
  })),
)
const StockPage = lazy(() =>
  import('@/pages/StockPage').then((m) => ({ default: m.StockPage })),
)
const TeamPage = lazy(() =>
  import('@/pages/TeamPage').then((m) => ({ default: m.TeamPage })),
)
const WorkOrderDetailPage = lazy(() =>
  import('@/pages/WorkOrderDetailPage').then((m) => ({
    default: m.WorkOrderDetailPage,
  })),
)
const WorkOrdersPage = lazy(() =>
  import('@/pages/WorkOrdersPage').then((m) => ({ default: m.WorkOrdersPage })),
)

/** Sayfa parçası inerken düzenin zıplamaması için sayfa iskeletiyle aynı ritim. */
function RouteFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-4 w-96" />
      <Skeleton className="h-48 w-full" />
    </div>
  )
}

function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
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
    </Suspense>
  )
}

export default App
