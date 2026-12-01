import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  Package,
  ScrollText,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { UserRole } from '@/lib/process'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  roles?: UserRole[]
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true },
  // Üretim ve sevkiyat ayrı sekme değil: iş emri listesindeki durum
  // filtresiyle ("Üretimde" / "Sevkiyatta") yönetilir.
  { to: '/is-emirleri', label: 'İş emirleri', icon: ClipboardList },
  { to: '/stok', label: 'Stok', icon: Package },
  { to: '/cari', label: 'Muhasebe', icon: Wallet, roles: ['owner', 'teklif'] },
  {
    to: '/rapor',
    label: 'Rapor',
    icon: BarChart3,
    roles: ['owner', 'teklif'],
  },
  { to: '/ekip', label: 'Ekip', icon: Users, roles: ['owner'] },
  { to: '/denetim', label: 'Denetim', icon: ScrollText, roles: ['owner'] },
  { to: '/ayarlar', label: 'Ayarlar', icon: Settings, roles: ['owner'] },
]

/** Henüz açılmamış alanlar. Menüde pasif görünürler, rota açmazlar. */
export const SOON_ITEMS: { label: string; icon: LucideIcon }[] = []

export function visibleNavItems(role: UserRole | undefined): NavItem[] {
  return NAV_ITEMS.filter(
    (item) => !item.roles || (role !== undefined && item.roles.includes(role)),
  )
}
