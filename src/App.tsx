import {
  canReadWorkOrders,
  canViewStock,
  canPrintQuotes,
  canViewAccounts,
  canViewAttendance,
  canManageAccounts,
  canViewReports,
} from '@/lib/permissions'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Skeleton } from '@/components/ui/skeleton'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import {
  GuestRoute,
  OwnerRoute,
  ProtectedRoute,
  PaidRoute,
  PermissionRoute,
} from '@/routes/guards'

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
const AttendancePage = lazy(() =>
  import('@/pages/AttendancePage').then((m) => ({ default: m.AttendancePage })),
)
const SubscriptionPage = lazy(() =>
  import('@/pages/SubscriptionPage').then((m) => ({
    default: m.SubscriptionPage,
  })),
)
const AccountsPage = lazy(() =>
  import('@/pages/AccountsPage').then((m) => ({ default: m.AccountsPage })),
)
const CashAccountDetailPage = lazy(() =>
  import('@/pages/CashAccountDetailPage').then((m) => ({
    default: m.CashAccountDetailPage,
  })),
)
const CashAccountsPage = lazy(() =>
  import('@/pages/CashAccountsPage').then((m) => ({
    default: m.CashAccountsPage,
  })),
)
const InvoiceDetailPage = lazy(() =>
  import('@/pages/InvoiceDetailPage').then((m) => ({
    default: m.InvoiceDetailPage,
  })),
)
const InvoiceFormPage = lazy(() =>
  import('@/pages/InvoiceFormPage').then((m) => ({
    default: m.InvoiceFormPage,
  })),
)
const InvoicePrintPage = lazy(() =>
  import('@/pages/InvoicePrintPage').then((m) => ({
    default: m.InvoicePrintPage,
  })),
)
const InvoicesPage = lazy(() =>
  import('@/pages/InvoicesPage').then((m) => ({ default: m.InvoicesPage })),
)
const PaymentsPage = lazy(() =>
  import('@/pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })),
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
const QuotePrintPage = lazy(() =>
  import('@/pages/QuotePrintPage').then((m) => ({ default: m.QuotePrintPage })),
)
const ReportsPage = lazy(() =>
  import('@/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })),
)
const SecurityPage = lazy(() =>
  import('@/pages/SecurityPage').then((m) => ({ default: m.SecurityPage })),
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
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
          <Route path="/sifremi-unuttum" element={<ForgotPasswordPage />} />
        </Route>
        {/* Oturum açıkken de açılabilir: bağlantı e-postadan gelir. */}
        <Route path="/davet" element={<ResetPasswordPage invitation />} />
        <Route path="/sifre-sifirla" element={<ResetPasswordPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route element={<PaidRoute />}>
            {/* Teklif çıktısı panel kabuğu olmadan açılır (yazdırma/PDF). */}
            <Route element={<PermissionRoute allow={canPrintQuotes} />}>
              <Route
                path="/is-emirleri/:id/teklif/:quoteId"
                element={<QuotePrintPage />}
              />
            </Route>
            <Route element={<PermissionRoute allow={canViewAccounts} />}>
              <Route
                path="/cari/faturalar/:id/yazdir"
                element={<InvoicePrintPage />}
              />
            </Route>
          </Route>
          <Route element={<AppShell />}>
            <Route element={<PaidRoute redirectTo="/puantaj" />}>
              <Route path="/" element={<DashboardPage />} />
            </Route>
            <Route path="/abonelik" element={<SubscriptionPage />} />
            <Route element={<PermissionRoute allow={canViewAttendance} />}>
              <Route path="/puantaj" element={<AttendancePage />} />
            </Route>
            <Route path="/guvenlik" element={<SecurityPage />} />
            <Route element={<PaidRoute />}>
              <Route element={<PermissionRoute allow={canReadWorkOrders} />}>
                <Route path="/is-emirleri" element={<WorkOrdersPage />} />
                <Route
                  path="/is-emirleri/:id"
                  element={<WorkOrderDetailPage />}
                />
              </Route>
              <Route element={<PermissionRoute allow={canViewStock} />}>
                <Route path="/stok" element={<StockPage />} />
                <Route path="/stok/:id" element={<StockDetailPage />} />
              </Route>
              <Route element={<PermissionRoute allow={canViewReports} />}>
                <Route path="/rapor" element={<ReportsPage />} />
              </Route>
              <Route element={<PermissionRoute allow={canManageAccounts} />}>
                <Route
                  path="/cari/faturalar/yeni"
                  element={<InvoiceFormPage />}
                />
                <Route
                  path="/cari/faturalar/:id/duzenle"
                  element={<InvoiceFormPage />}
                />
              </Route>
              <Route element={<PermissionRoute allow={canViewAccounts} />}>
                <Route path="/cari/faturalar" element={<InvoicesPage />} />
                <Route
                  path="/cari/faturalar/:id"
                  element={<InvoiceDetailPage />}
                />
                <Route path="/cari/tahsilat" element={<PaymentsPage />} />
                <Route path="/cari/kasa" element={<CashAccountsPage />} />
                <Route
                  path="/cari/kasa/:id"
                  element={<CashAccountDetailPage />}
                />
                <Route path="/cari" element={<AccountsPage />} />
                <Route path="/cari/:id" element={<AccountDetailPage />} />
              </Route>
              <Route element={<OwnerRoute />}>
                <Route path="/denetim" element={<AuditPage />} />
                <Route path="/ekip" element={<TeamPage />} />
                <Route path="/ayarlar" element={<SettingsPage />} />
              </Route>
            </Route>
          </Route>
        </Route>

        {/* Üretim ve sevkiyat artık iş emri listesinde durum filtresiyle
            yönetiliyor; eski bağlantılar oraya düşsün. */}
        <Route
          path="/uretim/*"
          element={<Navigate to="/is-emirleri?durum=uretimde" replace />}
        />
        <Route
          path="/sevkiyat/*"
          element={<Navigate to="/is-emirleri?durum=sevkiyatta" replace />}
        />
        <Route path="/roller" element={<Navigate to="/ekip" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default App
