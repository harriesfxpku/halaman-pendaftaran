import React from 'react'
import { Icon } from '../components/Icon'

interface LandingPageProps {
  onDaftar: () => void
}

export function LandingPage({ onDaftar }: LandingPageProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#101820] font-sans text-[#dedee3] selection:bg-[#367699]">
      {/* ── Background decorative gradient ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Radial glow kiri atas */}
        <div className="absolute -left-40 -top-40 h-[600px] w-[600px] rounded-full bg-[#0078d4]/10 blur-3xl" />
        {/* Radial glow kanan bawah */}
        <div className="absolute -bottom-32 right-0 h-[500px] w-[500px] rounded-full bg-[#60d5e8]/8 blur-3xl" />
        {/* Garis dekoratif diagonal */}
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.04]"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <line x1="0" y1="600" x2="1440" y2="0" stroke="#66bfff" strokeWidth="1" />
          <line x1="0" y1="800" x2="1440" y2="200" stroke="#66bfff" strokeWidth="1" />
          <line x1="720" y1="0" x2="720" y2="900" stroke="#66bfff" strokeWidth="0.5" />
        </svg>
      </div>

      {/* ── Header ── */}
      <header className="relative z-10 flex items-center justify-between border-b border-[#35414f] bg-[#181f28]/80 px-5 py-4 backdrop-blur-sm lg:px-10">
        {/* Logo / branding */}
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29485f]/50 bg-[#153a57] text-[#66bfff]">
            <Icon name="shield" className="!h-6 !w-6" />
          </span>
          <div>
            <div className="text-base font-bold tracking-[.1em] text-white">
              IP 555<span className="ml-0.5 text-[#66bfff]">.</span>
            </div>
            <div className="text-[10px] tracking-[.25em] text-[#b6b7bf]">IKATAN PERSAUDARAAN</div>
          </div>
        </div>

        {/* Nav desktop */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Navigasi utama">
          <span className="text-sm text-[#a5a7b0]">Sistem Pendaftaran Pengurus</span>
          <button
            onClick={onDaftar}
            className="flex min-h-10 items-center gap-2 rounded-lg border border-[#1685d4] bg-[#0078d4] px-4 text-sm font-semibold text-white transition hover:bg-[#1685d4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66bfff]"
          >
            Daftar Sekarang
            <Icon name="arrow" className="!h-4 !w-4" />
          </button>
        </nav>
      </header>

      {/* ── Hero Section ── */}
      <main className="relative z-10">
        <section
          className="mx-auto flex max-w-5xl flex-col items-center px-5 pb-16 pt-16 text-center md:pt-24 lg:pt-32"
          aria-labelledby="hero-heading"
        >
          {/* Badge atas */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#29485f] bg-[#192d40] px-4 py-1.5 text-xs font-medium text-[#73c7f2]">
            <Icon name="shield" className="!h-3.5 !w-3.5" />
            Pendaftaran Resmi Pengurus Periode 2025–2030
          </div>

          {/* Heading utama */}
          <h1
            id="hero-heading"
            className="mb-5 max-w-3xl text-3xl font-bold leading-tight tracking-tight text-[#f7f6f8] sm:text-4xl md:text-5xl"
          >
            Ikatan Persaudaraan{' '}
            <span className="text-[#66bfff]">Lima Lima Lima</span>
          </h1>

          {/* Sub-heading */}
          <p className="mb-3 text-lg font-semibold tracking-wide text-[#dddde1] sm:text-xl">
            Formulir Permohonan Pengurus
          </p>

          <p className="mb-10 max-w-xl text-sm leading-7 text-[#a5a7b0]">
            Bergabunglah bersama kami. Isi formulir pendaftaran secara online,
            lengkapi data diri Anda, dan jadilah bagian dari kepengurusan
            Ikatan Persaudaraan Lima Lima Lima.
          </p>

          {/* CTA utama — TOMBOL DAFTAR */}
          <button
            onClick={onDaftar}
            className="group relative mb-5 flex min-h-14 items-center gap-3 overflow-hidden rounded-xl border border-[#1685d4] bg-[#0078d4] px-8 text-base font-bold text-white shadow-lg shadow-[#0078d4]/30 transition-all hover:bg-[#1685d4] hover:shadow-[#0078d4]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66bfff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101820] active:scale-95"
          >
            {/* Shimmer effect */}
            <span
              aria-hidden="true"
              className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 group-hover:translate-x-full"
            />
            <Icon name="file" className="!h-5 !w-5" />
            DAFTAR
            <Icon name="arrow" className="!h-5 !w-5 transition-transform group-hover:translate-x-1" />
          </button>

          {/* Keterangan kecil */}
          <p className="flex items-center gap-1.5 text-xs text-[#808492]">
            <Icon name="info" className="!h-3.5 !w-3.5" />
            Pendaftaran terbuka untuk umum · Tanpa biaya pendaftaran
          </p>

          {/* ── Stat ringkasan ── */}
          <div className="mt-14 grid w-full max-w-2xl grid-cols-3 gap-4 rounded-2xl border border-[#35414f] bg-[#181f28] p-6">
            {[
              { value: '555', label: 'Nomor Ikatan' },
              { value: 'Terbuka', label: 'Status Pendaftaran' },
              { value: '100%', label: 'Berbasis Online' },
            ].map(stat => (
              <div key={stat.label} className="flex flex-col items-center gap-1">
                <span className="text-xl font-bold text-[#66bfff] sm:text-2xl">{stat.value}</span>
                <span className="text-xs text-[#a5a7b0]">{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Fitur / Langkah Pendaftaran ── */}
        <section
          className="mx-auto max-w-5xl px-5 pb-20"
          aria-labelledby="steps-heading"
        >
          <h2
            id="steps-heading"
            className="mb-8 text-center text-lg font-semibold text-[#f0f0f2]"
          >
            Cara Mendaftar
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                step: '01',
                icon: 'file' as const,
                title: 'Isi Formulir',
                desc: 'Lengkapi data diri, asal wilayah, dan informasi kontak Anda pada formulir yang tersedia.',
                color: '#66bfff',
              },
              {
                step: '02',
                icon: 'check' as const,
                title: 'Verifikasi Data',
                desc: 'Periksa kembali semua data sebelum mengirim. Pastikan nama dan nomor identitas sudah benar.',
                color: '#60d5e8',
              },
              {
                step: '03',
                icon: 'shield' as const,
                title: 'Kirim Permohonan',
                desc: 'Setelah dikirim, permohonan Anda akan diproses oleh tim kepengurusan IP 555.',
                color: '#73c7f2',
              },
            ].map(item => (
              <div
                key={item.step}
                className="rounded-xl border border-[#35414f] bg-[#181f28] p-5 transition hover:border-[#29485f]"
              >
                <div className="mb-4 flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 font-bold text-sm"
                    style={{ color: item.color }}
                  >
                    {item.step}
                  </span>
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{ color: item.color, background: 'rgba(255,255,255,0.05)' }}
                  >
                    <Icon name={item.icon} className="!h-4.5 !w-4.5" />
                  </span>
                </div>
                <h3 className="mb-2 font-semibold text-[#eeedf0]">{item.title}</h3>
                <p className="text-xs leading-6 text-[#a5a7b0]">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* CTA bawah */}
          <div className="mt-10 flex justify-center">
            <button
              onClick={onDaftar}
              className="group flex min-h-12 items-center gap-2.5 rounded-xl border border-[#35414f] bg-[#181f28] px-7 text-sm font-semibold text-[#66bfff] transition hover:border-[#29485f] hover:bg-[#20384c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66bfff]"
            >
              Mulai Pendaftaran
              <Icon name="chevron-right" className="!h-4 !w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t border-[#35414f] px-5 py-5 text-center text-xs text-[#808492] lg:px-10">
        <span>© 2025 Ikatan Persaudaraan Lima Lima Lima. Sistem Pendaftaran Pengurus.</span>
      </footer>
    </div>
  )
}
