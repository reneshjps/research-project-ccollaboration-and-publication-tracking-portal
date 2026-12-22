import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bell, ChevronDown, ChevronLeft, ChevronRight, LayoutDashboard, Menu, PanelLeftClose, Search, Settings, Users, X } from 'lucide-react'
import BrandMark from './BrandMark'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard, path: 'dashboard' },
  { label: 'Projects', icon: PanelLeftClose, path: 'projects' },
  { label: 'Researchers', icon: Users, path: 'researchers' },
  { label: 'Settings', icon: Settings, path: 'settings' },
]

export default function DashboardLayout({ role }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const location = useLocation()
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1)

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-navy-900 px-4 py-5 transition-transform duration-200 lg:translate-x-0 ${collapsed ? 'lg:w-24' : 'lg:w-72'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className={`flex items-center px-2 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <Link to={`/${role}/dashboard`}><BrandMark compact={collapsed} /></Link>
          <button className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={20} /></button>
        </div>
        {!collapsed && <div className="mx-2 mt-10 rounded-xl border border-white/10 bg-white/5 px-3 py-3"><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p><p className="mt-1 text-sm font-semibold text-slate-200">{roleLabel} portal</p></div>}
        <nav className="mt-8 space-y-1">
          {navItems.map(({ label, icon: Icon, path }) => <NavLink key={path} to={`/${role}/${path}`} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${isActive ? 'bg-teal-500 text-white shadow-lg shadow-teal-500/10' : 'text-slate-400 hover:bg-white/10 hover:text-white'} ${collapsed ? 'justify-center' : ''}`}><Icon size={19} /><span className={collapsed ? 'sr-only' : ''}>{label}</span></NavLink>)}
        </nav>
        {!collapsed && <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.04] p-4"><p className="text-sm font-semibold text-white">Build your research story</p><p className="mt-1 text-xs leading-5 text-slate-400">Your collaboration workspace is ready for the next phase.</p></div>}
        <button className="mt-5 hidden items-center justify-center rounded-xl p-3 text-slate-400 hover:bg-white/10 hover:text-white lg:flex" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={19} /> : <ChevronLeft size={19} />}</button>
      </aside>

      {mobileOpen && <button className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation overlay" />}
      <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-24' : 'lg:pl-72'}`}>
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3"><button className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={21} /></button><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{roleLabel} workspace</p><h1 className="font-display text-xl font-bold text-slate-900">{location.pathname.endsWith('dashboard') ? 'Research overview' : 'Workspace'}</h1></div></div>
          <div className="flex items-center gap-2 sm:gap-4"><div className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-400 md:flex"><Search size={16} /><span>Search workspace</span><kbd className="rounded bg-white px-1.5 py-0.5 text-[10px]">⌘K</kbd></div><button className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100" aria-label="Notifications"><Bell size={19} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-teal-500" /></button><div className="relative"><button className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-100" onClick={() => setProfileOpen((value) => !value)}><div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">AR</div><ChevronDown className="hidden text-slate-400 sm:block" size={16} /></button>{profileOpen && <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-xl"><p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Account</p><Link className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50" to={`/${role}/settings`}>Profile settings</Link><button className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-500 hover:bg-slate-50">Sign out (Phase 2)</button></div>}</div></div>
        </header>
        <main className="mx-auto max-w-[1600px] p-5 sm:p-8"><Outlet /></main>
      </div>
    </div>
  )
}
