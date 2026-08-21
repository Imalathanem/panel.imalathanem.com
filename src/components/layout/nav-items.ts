import {
  BarChart3,
  ClipboardList,
  Factory,
  LayoutDashboard,
  Package,
  ScrollText,
  Settings,
  Truck,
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
  { to: '/is-emirleri', label: 'İş emirleri', icon: ClipboardList },
  { to: '/uretim', label: 'Üretim', icon: Factory },
  { to: '/sevkiyat', label: 'Sevkiyat', icon: Truck },
  { to: '/stok', label: 'Stok', icon: Package },
  { to: '/cari', label: 'Cari', icon: Wallet },
  { to: '/rapor', label: 'Rapor', icon: BarChart3 },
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
