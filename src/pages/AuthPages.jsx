import { Link, useLocation } from 'react-router-dom'
import { Clock3, LockKeyhole, ShieldAlert } from 'lucide-react'
import ProtectedForm from '../components/AuthForm'
import AdminLoginForm from '../components/AdminLoginForm'
import { useAuth } from '../context/AuthContext'

export function LoginPage() { return <ProtectedForm mode="login" /> }
export function RegisterPage() { return <ProtectedForm mode="register" /> }
export function AdminLoginPage() { return <AdminLoginForm /> }
export function ForgotPasswordPage() { return <ProtectedForm mode="forgot" /> }
export function ResetPasswordPage() { return <ProtectedForm mode="reset" /> }

export function PendingApprovalPage() {
  const { signOut } = useAuth()
  return <StatusShell icon={Clock3} title="Your faculty application is under review" text="An administrator needs to approve your faculty access before you can enter the research workspace." action="Sign out" onAction={signOut} />
}

export function AccountStatusPage() {
  const location = useLocation()
  const { signOut } = useAuth()
  const rejected = location.state?.status === 'rejected'
  return <StatusShell icon={rejected ? ShieldAlert : LockKeyhole} title={rejected ? 'Access request not approved' : 'Account temporarily suspended'} text={rejected ? 'Please contact your research administrator if you believe this decision needs review.' : 'Your account cannot access restricted workspace actions while it is suspended.'} action="Sign out" onAction={signOut} />
}

export function UnauthorizedPage() { return <StatusShell icon={ShieldAlert} title="You do not have access to this workspace" text="This route is protected by your trusted database role. Return to your own dashboard to continue." action="Return home" href="/" /> }

function StatusShell({ icon: Icon, title, text, action, onAction, href = '/login' }) {
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5"><div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Icon size={27} /></div><h1 className="mt-6 font-display text-2xl font-bold text-slate-950">{title}</h1><p className="mt-3 leading-7 text-slate-500">{text}</p>{onAction ? <button onClick={onAction} className="mt-8 rounded-xl bg-navy-900 px-5 py-3 font-semibold text-white hover:bg-navy-800">{action}</button> : <Link to={href} className="mt-8 inline-flex rounded-xl bg-navy-900 px-5 py-3 font-semibold text-white hover:bg-navy-800">{action}</Link>}</div></main>
}
