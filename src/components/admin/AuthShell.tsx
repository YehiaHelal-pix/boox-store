import Image from 'next/image'
import type { ReactNode } from 'react'
import './admin-auth.css'

// Shared premium shell for owner auth pages (login + owner creation):
// midnight background, violet/blue neon glow, original neon logo,
// frosted-glass card. Visual only — no auth logic lives here.
export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  return (
    <main
      dir="rtl"
      className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#050507] px-4 py-10 sm:px-6"
      style={{ fontFamily: 'var(--font-body), system-ui, sans-serif' }}
    >
      {/* Neon glow field */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="adm-glow-drift absolute -top-40 right-[-15%] h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.34),transparent_65%)] blur-2xl" />
        <div className="absolute bottom-[-20%] left-[-12%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(14,165,233,0.26),transparent_65%)] blur-2xl" />
        <div className="absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.14),transparent_62%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-violet-400/50 to-transparent" />
      </div>

      <div className={`relative z-10 mx-auto w-full ${wide ? 'max-w-xl' : 'max-w-md'}`}
        style={{ maxWidth: wide ? 'min(36rem, calc(100vw - 2rem))' : 'min(28rem, calc(100vw - 2rem))' }}>
        <div className="adm-rise mb-7 flex flex-col items-center text-center">
          <div className="relative">
            <div aria-hidden className="absolute inset-0 -z-10 scale-150 rounded-full bg-violet-500/30 blur-2xl" />
            <Image
              src="/assets/boox-store-logo-neon.png"
              alt="Boox Store"
              width={150}
              height={100}
              priority
              className="h-auto w-[132px] drop-shadow-[0_0_22px_rgba(139,92,246,0.55)] sm:w-[150px]"
            />
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.42em] text-cyan-300/90">
            Boox Store · Owner
          </p>
          <h1
            className="mt-2 text-[30px] font-black leading-tight text-white sm:text-4xl"
            style={{ fontFamily: 'var(--font-headline), sans-serif' }}
          >
            {title}
          </h1>
          <p className="mt-2 max-w-sm text-sm leading-7 text-slate-400">{subtitle}</p>
        </div>

        <div className="adm-glass adm-rise adm-rise-1 rounded-[28px] p-6 sm:p-8">{children}</div>

        {footer ? <div className="adm-rise adm-rise-2 mt-6 text-center text-sm text-slate-400">{footer}</div> : null}
      </div>
    </main>
  )
}
