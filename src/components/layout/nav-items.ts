import {
  BarChart3,
  CalendarCheck,
  ClipboardList,
  LayoutDashboard,
  Package,
  ScrollText,
  Settings,
  Users,
  CreditCard,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { User } from '@/types/auth.types'
import {
  canReadWorkOrders,
  canViewStock,
  canViewAccounts,
  canViewReports,
  canManageTeam,
  canViewAttendance,
} from '@/lib/permissions'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  allow?: (user: User | undefined) => boolean
  end?: boolean
  /** Ucretsiz planda da acik (puantaj). Varsayilan: ucretli modul. */
  free?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true },
  // Üretim ve sevkiyat ayrı sekme değil: iş emri listesindeki durum
  // filtresiyle ("Üretimde" / "Sevkiyatta") yönetilir.
  {
    to: '/is-emirleri',
    label: 'İş emirleri',
    icon: ClipboardList,
    allow: canReadWorkOrders,
  },
  {
    to: '/puantaj',
    label: 'Puantaj',
    icon: CalendarCheck,
    allow: canViewAttendance,
    free: true,
  },
  { to: '/stok', label: 'Stok', icon: Package, allow: canViewStock },
  { to: '/cari', label: 'Muhasebe', icon: Wallet, allow: canViewAccounts },
  {
    to: '/rapor',
    label: 'Rapor',
    icon: BarChart3,
    allow: canViewReports,
  },
  { to: '/abonelik', label: 'Abonelik', icon: CreditCard, free: true },
  { to: '/ekip', label: 'Ekip', icon: Users, allow: canManageTeam },
  { to: '/denetim', label: 'Denetim', icon: ScrollText, allow: canManageTeam },
  { to: '/ayarlar', label: 'Ayarlar', icon: Settings, allow: canManageTeam },
]

/** Henüz açılmamış alanlar. Menüde pasif görünürler, rota açmazlar. */
export const SOON_ITEMS: { label: string; icon: LucideIcon }[] = []

export function visibleNavItems(
  user: User | undefined,
  fullAccess = true,
): NavItem[] {
  return NAV_ITEMS.filter(
    (item) => (fullAccess || item.free) && (!item.allow || item.allow(user)),
  )
}
