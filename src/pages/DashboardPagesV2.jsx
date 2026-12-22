import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, ArrowUpRight, BookOpen, CheckCircle2, ClipboardCheck, FileText, RefreshCw, Search, ShieldCheck, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { getDepartmentLabel } from '../lib/departments'
import { EmptyState, ErrorState } from '../components/StatePanels'
import LoadingSpinner from '../components/LoadingSpinner'

const content = {
  admin: { title: 'Institutional research at a glance', text: 'Monitor real account, project and publication activity across your college.' },
  faculty: { title: 'Guide your research teams', text: 'Keep projects moving and give every contributor a clear next step.' },
  student: { title: 'Your research journey', text: 'See your projects, tasks and opportunities in one place.' },
}

export default function DashboardHome({ role }) {
  const { profile, session, isConfigured } = useAuth()
  const userId = session?.user?.id
  const [stats, setStats] = useState({ primary: 0, secondary: 0, tertiary: 0, pending: 0 })
  const [loading, setLoading] = useState(Boolean(supabase))
  const name = profile?.full_name?.split(' ')[0] || 'Researcher'
  const department = profile?.departments

  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase || !userId) { setLoading(false); return }
      setLoading(true)
      const id = userId
      const queries = role === 'admin'
        ? [supabase.from('research_projects').select('id', { count: 'exact', head: true }), supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'faculty'), supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'), supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('approval_status', 'pending')]
        : role === 'faculty'
          ? [supabase.from('research_projects').select('id', { count: 'exact', head: true }).eq('owner_id', id), supabase.from('project_members').select('user_id', { count: 'exact', head: true }).eq('membership_status', 'active'), supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('created_by', id).neq('status', 'done'), supabase.from('publications').select('id', { count: 'exact', head: true }).eq('owner_id', id)]
          : [supabase.from('project_members').select('project_id', { count: 'exact', head: true }).eq('user_id', id).eq('membership_status', 'active'), supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('assignee_id', id).neq('status', 'done'), supabase.from('documents').select('id', { count: 'exact', head: true }).eq('uploaded_by', id), supabase.from('publications').select('id', { count: 'exact', head: true }).eq('owner_id', id)]
      const results = await Promise.all(queries)
      if (active) {
        setStats({ primary: results[0].count || 0, secondary: results[1].count || 0, tertiary: results[2].count || 0, pending: results[3].count || 0 })
        setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [role, userId])

  const cards = role === 'admin'
    ? [[stats.primary, 'Research projects', BookOpen, 'Visible to administrators'], [stats.secondary, 'Faculty', UsersRound, 'Approved or pending accounts'], [stats.tertiary, 'Students', UsersRound, 'Registered student accounts'], [stats.pending, 'Pending approvals', ClipboardCheck, 'Requires administrator review']]
    : role === 'faculty'
      ? [[stats.primary, 'Owned projects', BookOpen, 'Database-backed count'], [stats.secondary, 'Team members', UsersRound, 'Active memberships'], [stats.tertiary, 'Open tasks', ClipboardCheck, 'Tasks you created'], [stats.pending, 'Publications', FileText, 'Your publication records']]
      : [[stats.primary, 'Joined projects', BookOpen, 'Active memberships'], [stats.secondary, 'Open tasks', ClipboardCheck, 'Tasks assigned to you'], [stats.tertiary, 'Documents', FileText, 'Documents you uploaded'], [stats.pending, 'Publications', FileText, 'Your publication records']]

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-teal-700">Good morning, {name}</p>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-950">{content[role].title}</h2>
          <p className="mt-2 max-w-xl text-slate-500">{content[role].text}</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-sm text-teal-800"><span className="font-semibold">Department</span><span>{getDepartmentLabel(department)}</span></div>
        </div>
        {role === 'admin' && <Link to="/admin/users" className="rounded-xl bg-navy-900 px-4 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-navy-900/10 hover:bg-navy-800"><ShieldCheck className="mr-2 inline" size={16} />Review accounts</Link>}
      </div>
      {!isConfigured && <ErrorState message="Add Supabase environment variables to enable live account and workspace data." />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([value, label, Icon, meta]) => <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={label}><div className="flex items-start justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon size={19} /></div><ArrowUpRight className="text-slate-300" size={18} /></div><p className="mt-5 font-display text-3xl font-bold text-slate-950">{loading ? '—' : value}</p><p className="mt-1 text-sm font-medium text-slate-600">{label}</p><p className="mt-3 text-xs text-slate-400">{meta}</p></div>)}</div>
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]"><section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><h3 className="font-display text-lg font-bold text-slate-900">Research activity</h3><p className="mt-1 text-sm text-slate-500">Activity analytics will appear as records are added.</p></div><Activity className="text-teal-600" size={21} /></div><div className="mt-8"><EmptyState title="No activity yet" description="Create or join a project to start building your research timeline." /></div></section><section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><h3 className="font-display text-lg font-bold text-slate-900">Upcoming</h3><p className="mt-1 text-sm text-slate-500">Deadlines from your workspace</p></div><ClipboardCheck className="text-teal-600" size={21} /></div><div className="mt-5"><EmptyState title="No upcoming deadlines" description="Tasks and publication milestones will show here." /></div><Link className="mt-6 block text-sm font-semibold text-teal-700 hover:text-teal-800" to={`/${role}/projects`}>View workspace <ArrowUpRight className="ml-1 inline" size={15} /></Link></section></div>
    </div>
  )
}

export function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [departmentId, setDepartmentId] = useState('all')

  useEffect(() => {
    if (!supabase) return
    supabase.from('departments').select('id, name, code').eq('is_active', true).order('name').then(({ data }) => setDepartments(data || []))
  }, [])

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return }
    setLoading(true)
    setError('')
    let request = supabase.from('profiles').select('id, full_name, email, role, account_status, approval_status, faculty_id, roll_number, created_at, departments(name, code)').order('created_at', { ascending: false })
    if (role !== 'all') request = request.eq('role', role)
    if (status !== 'all') request = request.eq('account_status', status)
    if (departmentId !== 'all') request = request.eq('department_id', departmentId)
    const { data, error: requestError } = await request
    if (requestError) setError(requestError.message)
    else setUsers(data || [])
    setLoading(false)
  }, [role, status, departmentId])

  useEffect(() => { load() }, [load])

  const visible = useMemo(() => users.filter((user) => `${user.full_name} ${user.email} ${user.faculty_id || ''} ${user.roll_number || ''} ${user.departments?.name || ''}`.toLowerCase().includes(query.toLowerCase())), [users, query])

  async function review(user, decision) {
    if (!window.confirm(`${decision === 'approved' ? 'Approve' : 'Reject'} ${user.full_name}?`)) return
    const { error: actionError } = await supabase.rpc('admin_review_faculty', { target_user_id: user.id, decision })
    if (actionError) toast.error(actionError.message)
    else { toast.success(`Faculty account ${decision}.`); load() }
  }

  async function toggleStatus(user) {
    const next = user.account_status === 'suspended' ? 'active' : 'suspended'
    if (!window.confirm(`${next === 'suspended' ? 'Suspend' : 'Reactivate'} ${user.full_name}?`)) return
    const { error: actionError } = await supabase.rpc('admin_set_account_status', { target_user_id: user.id, next_status: next })
    if (actionError) toast.error(actionError.message)
    else { toast.success(`Account ${next}.`); load() }
  }

  return <div className="space-y-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">Administration</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">User management</h2><p className="mt-2 text-slate-500">Review faculty applications and manage account access.</p></div><button onClick={load} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={16} />Refresh</button></div><div className="grid gap-3 md:grid-cols-[1fr_180px_180px_220px]"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={18} /><input className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-teal-500" placeholder="Search users" value={query} onChange={(event) => setQuery(event.target.value)} /></label><select className="rounded-xl border border-slate-200 bg-white px-3 text-sm" value={role} onChange={(event) => setRole(event.target.value)}><option value="all">All roles</option><option value="faculty">Faculty</option><option value="student">Students</option><option value="admin">Admins</option></select><select className="rounded-xl border border-slate-200 bg-white px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option><option value="rejected">Rejected</option></select><select className="rounded-xl border border-slate-200 bg-white px-3 text-sm" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}><option value="all">All departments</option>{departments.map((department) => <option key={department.id} value={department.id}>{getDepartmentLabel(department)}</option>)}</select></div>{error && <ErrorState message={error} />}{loading ? <LoadingSpinner label="Loading users" /> : visible.length === 0 ? <EmptyState title="No users match" description="Try changing the search or filters." /> : <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="min-w-full text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">User</th><th className="px-5 py-4">Role</th><th className="px-5 py-4">Department</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{visible.map((user) => <tr key={user.id}><td className="px-5 py-4"><p className="font-semibold text-slate-800">{user.full_name}</p><p className="mt-1 text-xs text-slate-500">{user.email}</p></td><td className="px-5 py-4 capitalize text-slate-600">{user.role}</td><td className="px-5 py-4 text-slate-600">{getDepartmentLabel(user.departments)}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.approval_status === 'pending' ? 'bg-amber-50 text-amber-700' : user.account_status === 'suspended' || user.account_status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-teal-50 text-teal-700'}`}>{user.approval_status === 'pending' ? 'Pending approval' : user.account_status}</span></td><td className="px-5 py-4 text-right">{user.role === 'faculty' && user.approval_status === 'pending' && <><button onClick={() => review(user, 'approved')} className="mr-2 text-xs font-semibold text-teal-700 hover:text-teal-900">Approve</button><button onClick={() => review(user, 'rejected')} className="mr-2 text-xs font-semibold text-red-600 hover:text-red-800">Reject</button></>}{user.role !== 'admin' && user.approval_status !== 'pending' && <button onClick={() => toggleStatus(user)} className="text-xs font-semibold text-slate-600 hover:text-slate-900">{user.account_status === 'suspended' ? 'Reactivate' : 'Suspend'}</button>}</td></tr>)}</tbody></table></div>}</div>
}

export function ProfilePage() {
  const { profile, session, refreshProfile } = useAuth(); const [departments, setDepartments] = useState([]); const [form, setForm] = useState({}); const [busy, setBusy] = useState(false)
  useEffect(() => { if (profile) setForm({ full_name: profile.full_name || '', department_id: profile.department_id || '', year_of_study: profile.year_of_study || '', designation: profile.designation || '', specialization: profile.specialization || '', research_interests: profile.research_interests || '' }); if (supabase) supabase.from('departments').select('id,name,code').eq('is_active', true).order('name').then(({ data }) => setDepartments(data || [])) }, [profile])
  async function save(event) {
    event.preventDefault()
    if (!supabase || !session?.user) return
    if (['student', 'faculty'].includes(profile?.role) && !form.department_id) { toast.error('Select your department before saving your profile.'); return }
    setBusy(true)
    const profilePayload = { ...form, department_id: form.department_id || null, year_of_study: form.year_of_study || null }
    const { error } = await supabase.from('profiles').update(profilePayload).eq('id', session.user.id)
    setBusy(false)
    if (error) toast.error(error.message)
    else { await refreshProfile(); toast.success('Profile updated.') }
  }
  async function upload(event) { const file = event.target.files?.[0]; if (!file || !supabase) return; if (!file.type.startsWith('image/')) { toast.error('Choose an image file.'); return }; setBusy(true); const path = `${session.user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`; const { error: uploadError } = await supabase.storage.from('profile-photos').upload(path, file, { upsert: true, contentType: file.type }); if (!uploadError) { const { error } = await supabase.from('profiles').update({ avatar_url: path }).eq('id', session.user.id); if (error) toast.error(error.message); else { await refreshProfile(); toast.success('Profile photo updated.') } } else toast.error(uploadError.message); setBusy(false) }
  const field = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10'
  return <div className="max-w-3xl space-y-6"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">Account</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">Profile settings</h2><p className="mt-2 text-slate-500">Keep your academic profile current. Protected role and approval fields are managed by administrators.</p></div><form onSubmit={save} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><div className="flex items-center gap-4"><div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900 text-lg font-bold text-white">{profile?.full_name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div><p className="font-semibold text-slate-800">{profile?.email}</p><p className="mt-1 text-sm capitalize text-slate-500">{profile?.role} · {profile?.account_status}</p><label className="mt-2 inline-block cursor-pointer text-sm font-semibold text-teal-700">Upload photo<input type="file" accept="image/*" className="sr-only" onChange={upload} disabled={busy} /></label></div></div><div className="grid gap-5 sm:grid-cols-2"><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Full name</span><input className={field} value={form.full_name || ''} onChange={(event) => setForm({ ...form, full_name: event.target.value })} required /></label><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Department</span><select className={field} value={form.department_id || ''} onChange={(event) => setForm({ ...form, department_id: event.target.value })}><option value="">Select department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label></div>{profile?.role === 'student' && <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Year of study</span><input className={field} type="number" min="1" max="10" value={form.year_of_study || ''} onChange={(event) => setForm({ ...form, year_of_study: event.target.value })} /></label>}{profile?.role === 'faculty' && <div className="grid gap-5 sm:grid-cols-2"><label><span className="mb-2 block text-sm font-semibold text-slate-700">Designation</span><input className={field} value={form.designation || ''} onChange={(event) => setForm({ ...form, designation: event.target.value })} /></label><label><span className="mb-2 block text-sm font-semibold text-slate-700">Specialization</span><input className={field} value={form.specialization || ''} onChange={(event) => setForm({ ...form, specialization: event.target.value })} /></label></div>}<label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Research interests</span><textarea className={`${field} min-h-28`} value={form.research_interests || ''} onChange={(event) => setForm({ ...form, research_interests: event.target.value })} /></label><button disabled={busy} className="rounded-xl bg-navy-900 px-5 py-3 font-semibold text-white hover:bg-navy-800 disabled:opacity-60">{busy ? 'Saving…' : 'Save changes'}</button></form></div>
}

export function PlaceholderPage({ title, description }) { return <div className="space-y-6"><div><h2 className="font-display text-3xl font-bold tracking-tight text-slate-950">{title}</h2><p className="mt-2 text-slate-500">{description}</p></div><EmptyState title="No records yet" description="This module is connected to the Phase 2 data foundation. Records will appear here as you create them." /><div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600"><CheckCircle2 className="text-teal-600" size={19} />Secure empty state ready for the next module.</div></div> }
