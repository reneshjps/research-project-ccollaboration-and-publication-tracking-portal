import { Link } from 'react-router-dom'
import { ArrowRight, Mail, Lock, UserRound } from 'lucide-react'
import DemoNotice from './DemoNotice'
import BrandMark from './BrandMark'

export default function ProtectedForm({ mode }) {
  const isRegister = mode === 'register'
  const isForgot = mode === 'forgot'
  const title = isRegister ? 'Create your account' : isForgot ? 'Reset your password' : 'Welcome back'
  const subtitle = isRegister ? 'Join your academic research community.' : isForgot ? 'We will help you get back into your workspace.' : 'Sign in to continue your research journey.'

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[0.9fr_1.1fr]">
      <section className="surface-grid hidden overflow-hidden bg-navy-900 p-12 lg:flex lg:flex-col lg:justify-between">
        <BrandMark />
        <div className="max-w-lg">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-teal-300">Research with purpose</p>
          <h1 className="font-display text-5xl font-bold leading-tight text-white">Ideas become impact when people work together.</h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-slate-300">A focused workspace for discovering research opportunities, collaborating with mentors and tracking publications.</p>
        </div>
        <p className="text-sm text-slate-400">ResearchHub · Phase 1 prototype</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><BrandMark compact /></div>
          <div className="mb-8">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-teal-600">ResearchHub</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950">{title}</h2>
            <p className="mt-2 text-slate-500">{subtitle}</p>
          </div>
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <DemoNotice />
            {isRegister && <Field icon={UserRound} label="Full name" placeholder="Dr. or Student name" />}
            <Field icon={Mail} label="Email address" type="email" placeholder="you@college.edu" />
            {!isForgot && <Field icon={Lock} label="Password" type="password" placeholder="Enter your password" />}
            {isRegister && <Field icon={UserRound} label="Account type" as="select" options={['Student', 'Faculty']} />}
            <button type="button" className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 font-semibold text-white transition hover:bg-navy-800">
              {isForgot ? 'Send reset link' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} />
            </button>
            <p className="text-center text-xs text-slate-400">No account actions are performed in this Phase 1 interface.</p>
          </div>
          <div className="mt-6 text-center text-sm text-slate-500">
            {isForgot ? <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/login">Back to sign in</Link> : isRegister ? <>Already registered? <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/login">Sign in</Link></> : <>New to ResearchHub? <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/register">Create an account</Link></>}
          </div>
          {!isRegister && !isForgot && <div className="mt-4 text-center text-sm"><Link className="text-slate-500 hover:text-slate-800" to="/forgot-password">Forgot password?</Link></div>}
        </div>
      </section>
    </main>
  )
}

function Field({ icon: Icon, label, type = 'text', placeholder, as, options = [] }) {
  const className = 'w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10'
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <span className="relative block">
        <Icon className="absolute left-3.5 top-3.5 text-slate-400" size={17} />
        {as === 'select' ? <select className={className} defaultValue={options[0]}>{options.map((option) => <option key={option}>{option}</option>)}</select> : <input className={className} type={type} placeholder={placeholder} />}
      </span>
    </label>
  )
}
