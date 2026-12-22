import { useEffect, useState } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import BrandMark from './BrandMark'
import LoadingSpinner from './LoadingSpinner'
import { useAuth } from '../context/AuthContext'
import { getSupabaseConfigMessage, supabase } from '../lib/supabase'

export default function AdminLoginForm() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (profile?.role === 'admin' && profile.account_status === 'active' && profile.approval_status === 'approved') {
      navigate('/admin/dashboard', { replace: true })
    }
  }, [navigate, profile])

  async function submit(event) {
    event.preventDefault()
    if (!supabase) { toast.error(getSupabaseConfigMessage()); return }
    if (!email.trim() || !password) { toast.error('Email and password are required.'); return }
    setBusy(true)
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (error) { setBusy(false); toast.error(error.message); return }

    const { data: trustedProfile, error: profileError } = await supabase
      .from('profiles')
      .select('role, account_status, approval_status')
      .eq('id', data.user.id)
      .maybeSingle()

    const authorized = !profileError
      && trustedProfile?.role === 'admin'
      && trustedProfile.account_status === 'active'
      && trustedProfile.approval_status === 'approved'

    if (!authorized) {
      await supabase.auth.signOut()
      setBusy(false)
      toast.error('Administrator access is restricted to active, approved administrator accounts.')
      return
    }

    setBusy(false)
    toast.success('Welcome to the administrator workspace.')
    navigate('/admin/dashboard', { replace: true })
  }

  const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10'

  return <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[0.9fr_1.1fr]">
    <section className="surface-grid hidden overflow-hidden bg-navy-900 p-12 lg:flex lg:flex-col lg:justify-between"><BrandMark /><div className="max-w-lg"><p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-teal-300">ResearchHub administration</p><h1 className="font-display text-5xl font-bold leading-tight text-white">Keep research moving with confidence.</h1><p className="mt-6 max-w-md text-lg leading-8 text-slate-300">Manage researchers, departments and approval workflows from one protected workspace.</p></div><p className="text-sm text-slate-400">Authorized administrators only</p></section>
    <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8"><div className="w-full max-w-md"><div className="mb-10 lg:hidden"><BrandMark compact /></div><div className="mb-8"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><ShieldCheck size={25} /></div><p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">ResearchHub</p><h2 className="font-display text-3xl font-bold tracking-tight text-slate-950">Administrator Login</h2><p className="mt-2 text-slate-500">Authorized administrators only.</p></div>
      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Email address</span><span className="relative block"><Mail className="absolute left-3.5 top-3.5 text-slate-400" size={17} /><input className={inputClass} type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@college.edu" autoComplete="email" required /></span></label><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Password</span><span className="relative block"><LockKeyhole className="absolute left-3.5 top-3.5 text-slate-400" size={17} /><input className={inputClass} type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" required /><button type="button" onClick={() => setShowPassword((current) => !current)} className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:text-slate-700" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label><button disabled={busy || !supabase} type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 font-semibold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60">{busy ? <LoadingSpinner label="Signing in" /> : 'Login'}</button><div className="flex items-center justify-between text-sm"><Link className="font-semibold text-teal-700 hover:text-teal-800" to="/forgot-password">Forgot password?</Link><Link className="font-semibold text-slate-500 hover:text-slate-800" to="/login">Back to main login</Link></div><p className="text-center text-xs text-slate-400">Administrator permissions are verified against your Supabase profile.</p></form></div></section>
  </main>
}
