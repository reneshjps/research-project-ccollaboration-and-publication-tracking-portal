import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, Building2, CheckCircle2, Hash, Lock, Mail, ShieldCheck, UserRound } from 'lucide-react'
import toast from 'react-hot-toast'
import BrandMark from './BrandMark'
import LoadingSpinner from './LoadingSpinner'
import { useAuth } from '../context/AuthContext'
import { getSupabaseConfigMessage, supabase } from '../lib/supabase'
import { getDepartmentLabel } from '../lib/departments'

const initialValues = { full_name: '', email: '', roll_number: '', faculty_id: '', department_id: '', year_of_study: '', designation: '', specialization: '', research_interests: '', password: '', confirm_password: '', role: 'student' }

export default function AuthForm({ mode }) {
  const isRegister = mode === 'register'
  const isForgot = mode === 'forgot'
  const isReset = mode === 'reset'
  const navigate = useNavigate()
  const { isConfigured, profile } = useAuth()
  const [values, setValues] = useState(initialValues)
  const [departments, setDepartments] = useState([])
  const [departmentLoading, setDepartmentLoading] = useState(false)
  const [departmentError, setDepartmentError] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!supabase || !isRegister) return undefined
    let mounted = true
    setDepartmentLoading(true)
    setDepartmentError('')
    supabase.from('departments').select('id, name, code').eq('is_active', true).order('name').then(({ data, error }) => {
      if (!mounted) return
      if (error) setDepartmentError('Departments could not be loaded. Please refresh and try again.')
      else setDepartments(data || [])
      setDepartmentLoading(false)
    })
    return () => { mounted = false }
  }, [isRegister])

  useEffect(() => {
    if (profile && !isRegister && !isForgot && !isReset) navigate(`/${profile.role}/dashboard`, { replace: true })
  }, [profile, isRegister, isForgot, isReset, navigate])

  const title = isRegister ? 'Create your account' : isForgot ? 'Reset your password' : isReset ? 'Choose a new password' : 'Welcome back'
  const subtitle = isRegister ? 'Join your academic research community.' : isForgot ? 'We will help you get back into your workspace.' : isReset ? 'Set a secure password for your ResearchHub account.' : 'Sign in to continue your research journey.'
  const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10'
  const isFaculty = values.role === 'faculty'
  const configMessage = getSupabaseConfigMessage()
  function update(name, value) { setValues((current) => ({ ...current, [name]: value })) }

  async function submit(event) {
    event.preventDefault(); setMessage('')
    if (!supabase) { toast.error(configMessage); return }
    if (isReset) {
      if (values.password.length < 8 || values.password !== values.confirm_password) { toast.error('Passwords must match and be at least 8 characters.'); return }
      setBusy(true); const { error } = await supabase.auth.updateUser({ password: values.password }); setBusy(false)
      if (error) { toast.error(error.message); return }; toast.success('Password updated. You can now sign in.'); navigate('/login', { replace: true }); return
    }
    if (isForgot) {
      if (!values.email) { toast.error('Enter your email address.'); return }
      setBusy(true); const { error } = await supabase.auth.resetPasswordForEmail(values.email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/reset-password` }); setBusy(false)
      if (error) { toast.error(error.message); return }; setMessage('If an account exists for that email, a password reset link is on its way.'); return
    }
    if (!values.email || !values.password) { toast.error('Email and password are required.'); return }
    if (isRegister) {
      const required = isFaculty ? ['full_name', 'faculty_id', 'department_id', 'designation'] : ['full_name', 'roll_number', 'department_id', 'year_of_study']
      if (!values.department_id) { toast.error('Select your department before creating an account.'); return }
      if (required.some((key) => !String(values[key]).trim())) { toast.error('Complete all required account fields.'); return }
      if (values.password.length < 8 || values.password !== values.confirm_password) { toast.error('Passwords must match and be at least 8 characters.'); return }
    }
    setBusy(true)
    const response = isRegister
      ? await supabase.auth.signUp({ email: values.email.trim().toLowerCase(), password: values.password, options: { emailRedirectTo: `${window.location.origin}/login`, data: { ...values, requested_role: values.role } } })
      : await supabase.auth.signInWithPassword({ email: values.email.trim().toLowerCase(), password: values.password })
    setBusy(false)
    if (response.error) { toast.error(response.error.message); return }
    if (isRegister) { setMessage(isFaculty ? 'Your faculty application was submitted. Confirm your email, then wait for an administrator to approve access.' : 'Account created. Check your email to confirm your account before signing in.'); return }
    toast.success('Welcome back.')
    const { data: trustedProfile } = await supabase.from('profiles').select('role, account_status, approval_status').eq('id', response.data.user.id).maybeSingle()
    if (trustedProfile?.account_status === 'suspended') navigate('/account-status', { replace: true, state: { status: 'suspended' } })
    else if (trustedProfile?.approval_status === 'pending') navigate('/pending-approval', { replace: true })
    else if (trustedProfile?.account_status === 'rejected') navigate('/account-status', { replace: true, state: { status: 'rejected' } })
    else navigate(`/${trustedProfile?.role || 'student'}/dashboard`, { replace: true })
  }

  const footer = useMemo(() => isForgot || isReset ? <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/login">Back to sign in</Link> : isRegister ? <>Already registered? <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/login">Sign in</Link></> : <>New to ResearchHub? <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/register">Create an account</Link></>, [isForgot, isReset, isRegister])

  return <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[0.9fr_1.1fr]">
    <section className="surface-grid hidden overflow-hidden bg-navy-900 p-12 lg:flex lg:flex-col lg:justify-between"><BrandMark /><div className="max-w-lg"><p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-teal-300">Research with purpose</p><h1 className="font-display text-5xl font-bold leading-tight text-white">Ideas become impact when people work together.</h1><p className="mt-6 max-w-md text-lg leading-8 text-slate-300">A focused workspace for discovering research opportunities, collaborating with mentors and tracking publications.</p></div><p className="text-sm text-slate-400">ResearchHub · Secure academic collaboration</p></section>
    <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8"><div className="w-full max-w-2xl"><div className="mb-10 lg:hidden"><BrandMark compact /></div><div className="mb-8"><p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">ResearchHub</p><h2 className="font-display text-3xl font-bold tracking-tight text-slate-950">{title}</h2><p className="mt-2 text-slate-500">{subtitle}</p></div>
      {!isConfigured && <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">{configMessage}</div>}
      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {isRegister && <><div className="grid gap-3 sm:grid-cols-2"><RoleChoice active={!isFaculty} label="Student account" description="For enrolled researchers" onClick={() => update('role', 'student')} /><RoleChoice active={isFaculty} label="Faculty account" description="Requires admin approval" onClick={() => update('role', 'faculty')} /></div><Link to="/admin-login" className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:border-teal-300 hover:bg-teal-50"><ShieldCheck className="text-teal-700" size={19} /><span><span className="block text-sm font-bold text-slate-800">Administrator Login</span><span className="mt-0.5 block text-xs text-slate-500">Authorized administrators only</span></span></Link></>}
        {isRegister && <div className="grid gap-5 sm:grid-cols-2"><Field icon={UserRound} label="Full name" value={values.full_name} onChange={(v) => update('full_name', v)} placeholder="Your full name" required /><Field icon={Mail} label="Email address" type="email" value={values.email} onChange={(v) => update('email', v)} placeholder={isFaculty ? 'name@college.edu' : 'you@college.edu'} required /></div>}
        {!isRegister && !isReset && <Field icon={Mail} label="Email address" type="email" value={values.email} onChange={(v) => update('email', v)} placeholder="you@college.edu" required />}
        {isRegister && <><div className="grid gap-5 sm:grid-cols-2"><Field icon={Hash} label={isFaculty ? 'Faculty ID' : 'Roll number'} value={isFaculty ? values.faculty_id : values.roll_number} onChange={(v) => update(isFaculty ? 'faculty_id' : 'roll_number', v)} placeholder={isFaculty ? 'Faculty identifier' : 'Student roll number'} required /><DepartmentField departments={departments} value={values.department_id} onChange={(v) => update('department_id', v)} inputClass={inputClass} loading={departmentLoading} error={departmentError} /></div>{isFaculty ? <div className="grid gap-5 sm:grid-cols-2"><Field icon={BriefcaseBusiness} label="Designation" value={values.designation} onChange={(v) => update('designation', v)} placeholder="Assistant Professor" required /><Field icon={BriefcaseBusiness} label="Specialization" value={values.specialization} onChange={(v) => update('specialization', v)} placeholder="Research specialization" /></div> : <Field icon={Hash} label="Year of study" type="number" min="1" max="10" value={values.year_of_study} onChange={(v) => update('year_of_study', v)} placeholder="1" required />}<Field icon={BriefcaseBusiness} label="Research interests" value={values.research_interests} onChange={(v) => update('research_interests', v)} placeholder="Keywords, topics or methods" /></>}
        {!isForgot && <div className="grid gap-5 sm:grid-cols-2"><Field icon={Lock} label="Password" type="password" value={values.password} onChange={(v) => update('password', v)} placeholder="At least 8 characters" required />{(isRegister || isReset) && <Field icon={Lock} label="Confirm password" type="password" value={values.confirm_password} onChange={(v) => update('confirm_password', v)} placeholder="Repeat your password" required />}</div>}
        {message && <div className="flex items-start gap-2 rounded-xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm leading-6 text-teal-800"><CheckCircle2 className="mt-0.5 shrink-0" size={17} />{message}</div>}
        <button disabled={busy || !isConfigured} type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 font-semibold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60">{busy ? <LoadingSpinner label="Working" /> : <>{isForgot ? 'Send reset link' : isReset ? 'Update password' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></>}</button>
        <p className="text-center text-xs text-slate-400">Your role and account status are enforced by Supabase policies.</p>
      </form><div className="mt-6 text-center text-sm text-slate-500">{footer}</div>{!isRegister && !isForgot && !isReset && <div className="mt-4 text-center text-sm"><Link className="text-slate-500 hover:text-slate-800" to="/forgot-password">Forgot password?</Link></div>}</div></section>
  </main>
}

function Field({ icon: Icon, label, value, onChange, type = 'text', placeholder, required, min, max }) { return <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">{label}{required && <span className="text-teal-600"> *</span>}</span><span className="relative block"><Icon className="absolute left-3.5 top-3.5 text-slate-400" size={17} /><input className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10" type={type} min={min} max={max} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} /></span></label> }
function DepartmentField({ departments, value, onChange, inputClass, loading, error }) {
  const selected = departments.find((department) => department.id === value)
  const [query, setQuery] = useState(selected ? getDepartmentLabel(selected) : '')
  const [open, setOpen] = useState(false)
  const matches = departments.filter((department) => getDepartmentLabel(department).toLowerCase().includes(query.toLowerCase()))

  useEffect(() => {
    const nextDepartment = departments.find((department) => department.id === value)
    setQuery(nextDepartment ? getDepartmentLabel(nextDepartment) : '')
  }, [departments, value])

  function changeQuery(nextQuery) {
    setQuery(nextQuery)
    if (value) onChange('')
    setOpen(true)
  }

  function choose(department) {
    onChange(department.id)
    setQuery(getDepartmentLabel(department))
    setOpen(false)
  }

  return <label className="relative block"><span className="mb-2 block text-sm font-semibold text-slate-700">Department <span className="text-teal-600">*</span></span><span className="relative block"><Building2 className="absolute left-3.5 top-3.5 z-10 text-slate-400" size={17} /><input className={inputClass} value={query} onChange={(event) => changeQuery(event.target.value)} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} placeholder="Select your department" required aria-autocomplete="list" aria-expanded={open} aria-controls="department-options" />{open && <div id="department-options" role="listbox" className="absolute z-30 mt-2 max-h-60 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">{matches.length ? matches.map((department) => <button key={department.id} type="button" role="option" aria-selected={department.id === value} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(department)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-teal-50 hover:text-teal-800 ${department.id === value ? 'bg-teal-50 font-semibold text-teal-800' : ''}`}>{getDepartmentLabel(department)}</button>) : <p className="px-3 py-2 text-sm text-slate-500">No matching departments.</p>}</div>}</span>{loading && <span className="mt-2 block text-xs text-slate-400">Loading departments…</span>}{error && <span className="mt-2 block text-xs text-red-600">{error}</span>}{!loading && !error && !departments.length && <span className="mt-2 block text-xs text-amber-700">No active departments are available. Ask an administrator to run the department migration.</span>}</label>
}
function RoleChoice({ active, label, description, onClick }) { return <button type="button" onClick={onClick} className={`rounded-xl border p-4 text-left transition ${active ? 'border-teal-500 bg-teal-50 ring-4 ring-teal-500/10' : 'border-slate-200 bg-white hover:border-slate-300'}`}><p className="text-sm font-bold text-slate-800">{label}</p><p className="mt-1 text-xs text-slate-500">{description}</p></button> }
