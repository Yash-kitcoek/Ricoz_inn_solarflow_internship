<<<<<<< HEAD
import { LayoutDashboard, FolderKanban, ShieldCheck, Zap, Wallet, HardHat, Settings, ClipboardList, FileBarChart, Users, UserRound } from 'lucide-react'
=======
import { LayoutDashboard, FolderKanban, ShieldCheck, Zap, Wallet, HardHat, Settings, Layers } from 'lucide-react'
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
const ALL = ['admin', 'project_manager', 'engineer', 'contractor', 'finance'], STAFF = ['admin', 'project_manager', 'engineer']
// UI-level access only. The backend enforces the same rules on every request.
export const NAV = [{ href: '/', label: 'Overview', icon: LayoutDashboard, roles: ALL }, { href: '/projects', label: 'Projects', icon: FolderKanban, roles: ALL },
  { href: '/tasks', label: 'Operations Tasks', icon: ClipboardList, roles: ALL }, { href: '/reports', label: 'Daily Reports', icon: FileBarChart, roles: ALL },
  { href: '/permits', label: 'Permits & Approvals', icon: ShieldCheck, roles: STAFF }, { href: '/net-metering', label: 'Net Metering', icon: Zap, roles: STAFF },
  { href: '/payments', label: 'Payments', icon: Wallet, roles: ['admin', 'project_manager', 'finance', 'contractor'] }, { href: '/contractors', label: 'Contractors', icon: HardHat, roles: ['admin', 'project_manager', 'finance'] },
<<<<<<< HEAD
  { href: '/customers', label: 'Customers & Requests', icon: Users, roles: ['admin', 'project_manager', 'engineer'] },
  { href: '/settings', label: 'Users & Roles', icon: Settings, roles: ['admin'] },
  { href: '/customer', label: 'My Solar Projects', icon: UserRound, roles: ['customer'] }]
=======
  { href: '/designs', label: 'Designs', icon: Layers, roles: ALL },
  { href: '/audit', label: 'Audit log', icon: ShieldCheck, roles: ['admin'] },
  { href: '/settings', label: 'Users & Roles', icon: Settings, roles: ['admin'] }]
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
export const canSee = (role, pathname) => { const n = [...NAV].sort((a, b) => b.href.length - a.href.length).find(x => (x.href === '/' ? pathname === '/' : pathname.startsWith(x.href))); return !!n && n.roles.includes(role) }
export const isStaff = role => STAFF.includes(role)
