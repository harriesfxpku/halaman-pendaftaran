import React from 'react'
import { Icon } from '../components/Icon'
import { InfoPanel } from '../components/InfoPanel'

interface LandingPageProps {
  onDaftar: () => void
}

export function LandingPage({ onDaftar }: LandingPageProps) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#3a080c] font-sans text-[#f8f4ec] selection:bg-[#d4af37] selection:text-[#3a080c]">
      {/* ── Header ── */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#d4af37]/25 bg-[#240407]/95 px-4 py-3.5 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4af37]/50 bg-[#3a080c] text-[#d4af37]">
            <Icon name="shield" className="!h-5 !w-5" />
          </span>
          <div>
            <div className="text-sm font-bold tracking-[.1em] text-white sm:text-base">
              IP 555<span className="ml-0.5 text-[#d4af37]">.</span>
            </div>
            <div className="text-[9px] tracking-[.22em] text-[#f0d77a]/80">IKATAN PERSAUDARAAN</div>
          </div>
        </div>

        <button
          onClick={onDaftar}
          className="flex min-h-10 items-center gap-2 rounded-lg border border-[#d4af37] bg-[#d4af37] px-4 text-xs font-bold text-[#3a080c] shadow-sm transition hover:bg-[#f0d77a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d77a] sm:text-sm"
        >
          <span>Daftar Sekarang</span>
          <Icon name="arrow" className="!h-4 !w-4" />
        </button>
      </header>

      {/* ── Main Content: Full-Bleed Visual + CTA ── */}
      <main className="w-full">
        <InfoPanel
          ctaSlot={
            <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 rounded-2xl border border-[#d4af37]/35 bg-[#240407]/90 p-5 text-center shadow-xl sm:flex-row sm:justify-between sm:text-left">
              <div>
                <h2 className="text-sm font-bold text-white sm:text-base">
                  Formulir Permohonan Pengurus Periode 2025–2030
                </h2>
                <p className="mt-0.5 text-xs text-[#e8dcc6]/85">
                  Pendaftaran terbuka untuk umum · Berbasis online · Tanpa biaya pendaftaran
                </p>
              </div>
              <button
                onClick={onDaftar}
                className="group flex min-h-12 w-full shrink-0 items-center justify-center gap-2.5 rounded-xl border border-[#f0d77a]/60 bg-gradient-to-r from-[#d4af37] to-[#f0d77a] px-7 text-sm font-extrabold text-[#3a080c] shadow-lg shadow-black/30 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d77a] active:scale-95 sm:w-auto"
              >
                <Icon name="file" className="!h-4.5 !w-4.5" />
                <span>DAFTAR SEKARANG</span>
                <Icon name="arrow" className="!h-4.5 !w-4.5 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          }
        />
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-[#d4af37]/20 bg-[#240407] px-4 py-5 text-center text-xs text-[#e8dcc6]/70">
        <span>© 2025 Ikatan Persaudaraan Lima Lima Lima. Sistem Pendaftaran Pengurus.</span>
      </footer>
    </div>
  )
}
