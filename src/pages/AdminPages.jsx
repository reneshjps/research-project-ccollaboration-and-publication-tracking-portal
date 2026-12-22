import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, BarChart3, BookOpen, CheckCircle2, ClipboardCheck, FileText, FolderKanban, GraduationCap, RefreshCw, Search, ShieldCheck, UserCheck, UserRound, UsersRound } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { getDepartmentLabel } from '../lib/departments'
import { ADMIN_DATA_CHANGED_EVENT, notifyAdminDataChanged } from '../lib/adminEvents'
import { EmptyState, ErrorState } from '../components/StatePanels'
import LoadingSpinner from '../components/LoadingSpinner'

const adminStats = [
  ['totalUsers', 'Total registered users', UsersRound],
  ['students', 'Total students', GraduationCap],
  ['faculty', 'Total faculty members', UserCheck],
  ['pendingFaculty', 'Pending faculty approvals', ClipboardCheck],
  ['activeDepartments', 'Active departments', FolderKanban],
  ['activeAccounts', 'Active accounts', CheckCircle2],
  ['suspendedAccounts', 'Suspended accounts', ShieldCheck],
  ['projects', 'Total research projects', BookOpen],
  ['publications', 'Total publications', FileText],
]

export function AdminDashboardPage() {
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return }
    setLoading(true)
    setError('')
    const results = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'faculty'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'faculty').eq('approval_status', 'pending'),
      supabase.from('departments').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('account_status', 'active'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('account_status', 'suspended'),
      supabase.from('research_projects').select('id', { count: 'exact', head: true }),
      supabase.from('publications').select('id', { count: 'exact', head: true }),
    ])
    const failed = results.find((result) => result.error)
    if (failed) setError(failed.error.message)
    else setStats(Object.fromEntries(adminStats.map(([key], index) => [key, results[index].count || 0])))
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    window.addEventListener(ADMIN_DATA_CHANGED_EVENT, load)
    return () => window.removeEventListener(ADMIN_DATA_CHANGED_EVENT, load)
  }, [load])

  return <div className="space-y-8"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">Administration</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">Administrator dashboard</h2><p className="mt-2 max-w-xl text-slate-500">A live overview of users, approvals and research records in ResearchHub.</p></div><button onClick={load} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={16} />Refresh statistics</button></div>{error && <ErrorState message={error} />}<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{adminStats.map(([key, label, Icon]) => <div key={key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon size={19} /></div><BarChart3 className="text-slate-300" size={18} /></div><p className="mt-5 font-display text-3xl font-bold text-slate-950">{loading ? '—' : stats[key] ?? 0}</p><p className="mt-1 text-sm font-medium text-slate-600">{label}</p><p className="mt-3 text-xs text-slate-400">Live Supabase count</p></div>)}</div><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><Activity className="text-teal-600" size={21} /><div><h3 className="font-display text-lg font-bold text-slate-900">Administrator controls</h3><p className="mt-1 text-sm text-slate-500">Use the sidebar to review accounts, manage departments and inspect activity.</p></div></div></div></div>
}

const directoryCopy = {
  all: ['User management', 'Review faculty applications and manage account access.'],
  student: ['Student management', 'Search students, correct department assignments and manage account access.'],
  faculty: ['Faculty management', 'View faculty members, departments and account access.'],
  approvals: ['Faculty approvals', 'Approve or reject pending faculty applications with an audit note.'],
}

export function AdminDirectoryPage({ mode = 'all' }) {
  const fixedRole = mode === 'student' ? 'student' : mode === 'faculty' || mode === 'approvals' ? 'faculty' : 'all'
  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [role, setRole] = useState(fixedRole)
  const [status, setStatus] = useState('all')
  const [departmentId, setDepartmentId] = useState('all')
  const [expandedId, setExpandedId] = useState('')
  const [savingId, setSavingId] = useState('')

  useEffect(() => {
    if (!supabase) return
    supabase.from('departments').select('id, name, code, is_active').order('name').then(({ data }) => setDepartments(data || []))
  }, [])

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return }
    setLoading(true)
    setError('')
    let request = supabase.from('profiles').select('id, full_name, email, role, account_status, approval_status, faculty_id, roll_number, year_of_study, designation, specialization, research_interests, department_id, created_at, departments(name, code)').order('created_at', { ascending: false })
    if (role !== 'all') request = request.eq('role', role)
    if (mode === 'approvals') request = request.eq('approval_status', 'pending')
    if (status !== 'all') request = request.eq('account_status', status)
    if (departmentId !== 'all') request = request.eq('department_id', departmentId)
    const { data, error: requestError } = await request
    if (requestError) setError(requestError.message)
    else setUsers(data || [])
    setLoading(false)
  }, [departmentId, mode, role, status])

  useEffect(() => { load() }, [load])

  const visible = useMemo(() => users.filter((user) => `${user.full_name} ${user.email} ${user.faculty_id || ''} ${user.roll_number || ''} ${user.departments?.name || ''}`.toLowerCase().includes(query.toLowerCase())), [query, users])
  const [title, subtitle] = directoryCopy[mode]

  async function changeDepartment(user, nextDepartmentId) {
    if (!nextDepartmentId) { toast.error('A valid department is required.'); return }
    setSavingId(user.id)
    const { error: updateError } = await supabase.from('profiles').update({ department_id: nextDepartmentId }).eq('id', user.id)
    setSavingId('')
    if (updateError) toast.error(updateError.message)
    else { toast.success('Department assignment updated.'); notifyAdminDataChanged(); load() }
  }

  async function review(user, decision) {
    const note = decision === 'rejected' ? window.prompt('Reason for rejecting this faculty application:') : window.prompt('Optional approval note:')
    if (decision === 'rejected' && !note?.trim()) { toast.error('A rejection reason is required.'); return }
    const { error: actionError } = await supabase.rpc('admin_review_faculty', { target_user_id: user.id, decision, decision_note: note?.trim() || null })
    if (actionError) toast.error(actionError.message)
    else { toast.success(`Faculty application ${decision}.`); notifyAdminDataChanged(); load() }
  }

  async function toggleStatus(user) {
    const next = user.account_status === 'suspended' ? 'active' : 'suspended'
    if (!window.confirm(`${next === 'suspended' ? 'Suspend' : 'Reactivate'} ${user.full_name}?`)) return
    const { error: actionError } = await supabase.rpc('admin_set_account_status', { target_user_id: user.id, next_status: next })
    if (actionError) toast.error(actionError.message)
    else { toast.success(`Account ${next}.`); notifyAdminDataChanged(); load() }
  }

  return <div className="space-y-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">Administration</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">{title}</h2><p className="mt-2 text-slate-500">{subtitle}</p></div><button onClick={load} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={16} />Refresh</button></div><div className="grid gap-3 md:grid-cols-[1fr_180px_180px_220px]"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={18} /><input className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-teal-500" placeholder="Search by name, email or ID" value={query} onChange={(event) => setQuery(event.target.value)} /></label>{fixedRole === 'all' ? <select className="rounded-xl border border-slate-200 bg-white px-3 text-sm" value={role} onChange={(event) => setRole(event.target.value)}><option value="all">All roles</option><option value="faculty">Faculty</option><option value="student">Students</option><option value="admin">Admins</option></select> : <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm capitalize text-slate-500">{fixedRole === 'student' ? 'Students' : 'Faculty'}</div>}<select className="rounded-xl border border-slate-200 bg-white px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option><option value="rejected">Rejected</option></select><select className="rounded-xl border border-slate-200 bg-white px-3 text-sm" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}><option value="all">All departments</option>{departments.filter((department) => department.is_active !== false).map((department) => <option key={department.id} value={department.id}>{getDepartmentLabel(department)}</option>)}</select></div>{error && <ErrorState message={error} />}{loading ? <LoadingSpinner label="Loading accounts" /> : visible.length === 0 ? <EmptyState title="No users match" description="Try changing the search or filters." /> : <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="min-w-full text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">User</th><th className="px-5 py-4">Role</th><th className="px-5 py-4">Department</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{visible.map((user) => <><tr key={user.id}><td className="px-5 py-4"><p className="font-semibold text-slate-800">{user.full_name}</p><p className="mt-1 text-xs text-slate-500">{user.email}</p></td><td className="px-5 py-4 capitalize text-slate-600">{user.role}</td><td className="px-5 py-4"><select aria-label={`Department for ${user.full_name}`} disabled={savingId === user.id || user.role === 'admin'} className="max-w-xs rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-600" value={user.department_id || ''} onChange={(event) => changeDepartment(user, event.target.value)}><option value="">Unassigned</option>{departments.filter((department) => department.is_active !== false).map((department) => <option key={department.id} value={department.id}>{getDepartmentLabel(department)}</option>)}</select></td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.approval_status === 'pending' ? 'bg-amber-50 text-amber-700' : user.account_status === 'suspended' || user.account_status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-teal-50 text-teal-700'}`}>{user.approval_status === 'pending' ? 'Pending approval' : user.account_status}</span></td><td className="px-5 py-4 text-right"><button onClick={() => setExpandedId(expandedId === user.id ? '' : user.id)} className="mr-3 text-xs font-semibold text-slate-600 hover:text-slate-900">{expandedId === user.id ? 'Hide' : 'View'}</button>{user.role === 'faculty' && user.approval_status === 'pending' && <><button onClick={() => review(user, 'approved')} className="mr-2 text-xs font-semibold text-teal-700 hover:text-teal-900">Approve</button><button onClick={() => review(user, 'rejected')} className="mr-2 text-xs font-semibold text-red-600 hover:text-red-800">Reject</button></>}{user.role !== 'admin' && user.approval_status !== 'pending' && <button onClick={() => toggleStatus(user)} className="text-xs font-semibold text-slate-600 hover:text-slate-900">{user.account_status === 'suspended' ? 'Reactivate' : 'Suspend'}</button>}</td></tr>{expandedId === user.id && <tr key={`${user.id}-details`}><td colSpan="5" className="bg-slate-50 px-5 py-4"><div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-3"><span><strong className="text-slate-800">Email:</strong> {user.email}</span><span><strong className="text-slate-800">Roll / Faculty ID:</strong> {user.roll_number || user.faculty_id || '—'}</span><span><strong className="text-slate-800">Department:</strong> {getDepartmentLabel(user.departments)}</span><span><strong className="text-slate-800">Year:</strong> {user.year_of_study || '—'}</span><span><strong className="text-slate-800">Designation:</strong> {user.designation || '—'}</span><span><strong className="text-slate-800">Specialization:</strong> {user.specialization || '—'}</span><span className="sm:col-span-3"><strong className="text-slate-800">Research interests:</strong> {user.research_interests || '—'}</span></div></td></tr>}</>)}</tbody></table></div>}</div>
}

export function DepartmentManagementPage() {
  const [rows, setRows] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [form, setForm] = useState({ name: '', code: '', is_active: true })
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return }
    setLoading(true)
    const [departmentResult, profileResult] = await Promise.all([
      supabase.from('departments').select('id, name, code, is_active, created_at').order('name'),
      supabase.from('profiles').select('id, role, department_id'),
    ])
    if (departmentResult.error || profileResult.error) setError(departmentResult.error?.message || profileResult.error?.message || 'Departments could not be loaded.')
    else {
      const counts = (profileResult.data || []).reduce((result, profile) => { if (!result[profile.department_id]) result[profile.department_id] = { student: 0, faculty: 0 }; if (profile.role === 'student') result[profile.department_id].student += 1; if (profile.role === 'faculty') result[profile.department_id].faculty += 1; return result }, {})
      setRows((departmentResult.data || []).map((department) => ({ ...department, counts: counts[department.id] || { student: 0, faculty: 0 } })))
      setError('')
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])
  const visible = rows.filter((department) => (status === 'all' || (status === 'active' ? department.is_active : !department.is_active)) && `${department.name} ${department.code}`.toLowerCase().includes(query.toLowerCase()))

  function resetForm() { setForm({ name: '', code: '', is_active: true }); setEditingId('') }
  function edit(department) { setEditingId(department.id); setForm({ name: department.name, code: department.code, is_active: department.is_active }) }

  async function save(event) {
    event.preventDefault()
    if (!form.name.trim() || !form.code.trim()) { toast.error('Department name and code are required.'); return }
    setBusy(true)
    const payload = { name: form.name.trim(), code: form.code.trim().toUpperCase(), is_active: form.is_active }
    const result = editingId ? await supabase.from('departments').update(payload).eq('id', editingId) : await supabase.from('departments').insert(payload)
    setBusy(false)
    if (result.error) toast.error(result.error.message)
    else { toast.success(editingId ? 'Department updated.' : 'Department added.'); resetForm(); notifyAdminDataChanged(); load() }
  }

  async function toggle(department) {
    const { error: updateError } = await supabase.from('departments').update({ is_active: !department.is_active }).eq('id', department.id)
    if (updateError) toast.error(updateError.message)
    else { toast.success(`Department ${department.is_active ? 'deactivated' : 'activated'}.`); notifyAdminDataChanged(); load() }
  }

  return <div className="space-y-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">Administration</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">Department management</h2><p className="mt-2 text-slate-500">Manage active departments and see the student/faculty distribution.</p></div><button onClick={load} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={16} />Refresh</button></div><div className="grid gap-6 xl:grid-cols-[0.7fr_1.3fr]"><form onSubmit={save} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h3 className="font-display text-lg font-bold text-slate-900">{editingId ? 'Edit department' : 'Add department'}</h3><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Department name</span><input className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Computer Science and Engineering" required /></label><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Department code</span><input className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm uppercase outline-none focus:border-teal-500" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="CSE" required /></label><label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} />Active department</label><div className="flex gap-3"><button disabled={busy} className="rounded-xl bg-navy-900 px-4 py-3 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60">{busy ? 'Saving…' : editingId ? 'Save changes' : 'Add department'}</button>{editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>}</div><p className="text-xs leading-5 text-slate-400">Departments are deactivated instead of deleted so existing user assignments remain valid.</p></form><section className="space-y-4"><div className="grid gap-3 sm:grid-cols-[1fr_180px]"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={18} /><input className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-teal-500" placeholder="Search departments" value={query} onChange={(event) => setQuery(event.target.value)} /></label><select className="rounded-xl border border-slate-200 bg-white px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></div>{error && <ErrorState message={error} />}{loading ? <LoadingSpinner label="Loading departments" /> : visible.length === 0 ? <EmptyState title="No departments match" description="Add a department or change the search filter." /> : <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="min-w-full text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">Department</th><th className="px-5 py-4">Code</th><th className="px-5 py-4">Students</th><th className="px-5 py-4">Faculty</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{visible.map((department) => <tr key={department.id}><td className="px-5 py-4 font-semibold text-slate-800">{department.name}</td><td className="px-5 py-4 text-slate-600">{department.code}</td><td className="px-5 py-4 text-slate-600">{department.counts.student}</td><td className="px-5 py-4 text-slate-600">{department.counts.faculty}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${department.is_active ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-500'}`}>{department.is_active ? 'Active' : 'Inactive'}</span></td><td className="px-5 py-4 text-right"><button onClick={() => edit(department)} className="mr-3 text-xs font-semibold text-teal-700 hover:text-teal-900">Edit</button><button onClick={() => toggle(department)} className="text-xs font-semibold text-slate-600 hover:text-slate-900">{department.is_active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table></div>}</section></div></div>
}

export function ActivityLogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.from('activity_logs').select('id, action, entity_type, entity_id, metadata, created_at').order('created_at', { ascending: false }).limit(100).then(({ data, error: requestError }) => { if (requestError) setError(requestError.message); else setLogs(data || []); setLoading(false) })
  }, [])
  return <div className="space-y-6"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">Administration</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">Activity logs</h2><p className="mt-2 text-slate-500">Recent privileged actions recorded by Supabase.</p></div>{error && <ErrorState message={error} />}{loading ? <LoadingSpinner label="Loading activity" /> : logs.length === 0 ? <EmptyState title="No activity recorded" description="Administrative actions will appear here after the first operation." /> : <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="min-w-full text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">Action</th><th className="px-5 py-4">Entity</th><th className="px-5 py-4">Record</th><th className="px-5 py-4">Time</th></tr></thead><tbody className="divide-y divide-slate-100">{logs.map((log) => <tr key={log.id}><td className="px-5 py-4 font-semibold text-slate-800">{log.action}</td><td className="px-5 py-4 text-slate-600">{log.entity_type}</td><td className="px-5 py-4 text-xs text-slate-500">{log.entity_id || '—'}</td><td className="px-5 py-4 text-slate-500">{new Date(log.created_at).toLocaleString()}</td></tr>)}</tbody></table></div>}</div>
}

export function EmptyAdminModule({ title, description }) {
  return <div className="space-y-6"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">Administration</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">{title}</h2><p className="mt-2 text-slate-500">{description}</p></div><EmptyState title="Module ready for the next phase" description="No mock records are shown. This secure empty state will be replaced by the database-backed module when it is implemented." /></div>
}
