import React from 'react'
import { Icon } from './Icon'

const KEUNGGULAN_ITEMS = [
  { number: '01', title: 'Mempererat Persaudaraan', icon: 'users' as const },
  { number: '02', title: 'Memperkuat Organisasi', icon: 'shield' as const },
  { number: '03', title: 'Mengembangkan Usaha Anggota', icon: 'star' as const },
  { number: '04', title: 'Bersama Membangun Ekonomi Sejahtera', icon: 'check' as const },
]

const ALUR_ITEMS = [
  { step: '1', title: 'Isi Formulir Online', desc: 'Lengkapi identitas diri & wilayah kepengurusan.' },
  { step: '2', title: 'Unggah Dokumen', desc: 'Siapkan pasfoto diri & foto e-KTP asli.' },
  { step: '3', title: 'Kirim Pendaftaran', desc: 'Bubuhkan tanda tangan digital lalu kirim.' },
  { step: '4', title: 'Proses Verifikasi', desc: 'Tim IP 555 memverifikasi berkas Anda.' },
]

interface InfoPanelProps {
  /** Opsional: tombol CTA di bagian bawah panel (mis. di LandingPage) */
  ctaSlot?: React.ReactNode
  /** Mode kompak untuk sidebar split-screen pada halaman form */
  compact?: boolean
}

export function InfoPanel({ ctaSlot, compact = false }: InfoPanelProps) {
  return (
    <div className="flex flex-col bg-[#3a080c] text-[#f8f4ec]">
      {/* ── Visual Banner Responsif (.webp) ── */}
      <div className="relative w-full overflow-hidden bg-[#240407]">
        {/* Gambar khusus PC / Widescreen */}
        <img
          src="/images/bg-daftar-pc.webp"
          alt="Ikatan Persaudaraan 555"
          className="hidden h-auto w-full object-cover lg:block"
        />
        {/* Gambar khusus HP / Mobile Vertical */}
        <img
          src="/images/bg-daftar-hp.webp"
          alt="Ikatan Persaudaraan 555"
          className="block h-auto w-full object-cover lg:hidden"
        />
        {/* Gradasi halus menyatu ke latar marun */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#3a080c] to-transparent"
        />
      </div>

      {/* ── Konten Informasi Organisasi ── */}
      <div className={`space-y-6 ${compact ? 'px-5 pb-7 pt-4 sm:px-7' : 'px-5 pb-10 pt-5 sm:px-8 lg:px-10'}`}>
        {/* Headline & Subheadline */}
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/40 bg-[#240407]/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#f0d77a]">
            <Icon name="shield" className="!h-3.5 !w-3.5 text-[#d4af37]" />
            IKATAN PERSAUDARAAN 555
          </div>

          <h2 className="text-xl font-extrabold leading-snug tracking-tight text-white sm:text-2xl">
            Menyatukan Data,{' '}
            <span className="text-[#d4af37]">Menguatkan Persaudaraan.</span>
          </h2>

          <p className="text-xs leading-relaxed text-[#f1e6d2]/90 sm:text-sm">
            Mari Bergabung dengan Ikatan Persaudaraan 555 — Bersama kita membangun ekonomi sejahtera dan memperkuat
            jaringan persaudaraan di seluruh Indonesia.
          </p>
        </div>

        {/* Keunggulan: Grid 2x2 di HP, sejajar 4 kolom di PC */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#d4af37]">
            Kenapa Bergabung dengan 555?
          </h3>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {KEUNGGULAN_ITEMS.map((item) => (
              <div
                key={item.number}
                className="flex flex-col justify-between rounded-xl border border-[#d4af37]/30 bg-[#240407]/75 p-3 transition hover:border-[#d4af37]/60"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#d4af37]/15 text-[#d4af37]">
                    <Icon name={item.icon} className="!h-4 !w-4" />
                  </span>
                  <span className="text-[10px] font-bold text-[#d4af37]/70">{item.number}</span>
                </div>
                <p className="text-[11px] font-semibold leading-snug text-[#f8f4ec] sm:text-xs">
                  {item.title}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Alur Pendaftaran: 4 Tahapan Berurutan */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#d4af37]">
            Alur Pendaftaran Sangat Mudah!
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {ALUR_ITEMS.map((item) => (
              <div
                key={item.step}
                className="flex items-start gap-3 rounded-xl border border-[#d4af37]/20 bg-[#240407]/60 p-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d4af37] text-xs font-extrabold text-[#3a080c]">
                  {item.step}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#e8dcc6]/80">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA opsional */}
        {ctaSlot && <div className="pt-1">{ctaSlot}</div>}

        {/* Lencana Keamanan & Tagline Penutup */}
        <div className="space-y-3 border-t border-[#d4af37]/25 pt-4">
          <div className="flex items-start gap-3 rounded-xl border border-[#d4af37]/30 bg-[#240407]/80 p-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#d4af37]/15 text-[#d4af37]">
              <Icon name="shield" className="!h-4.5 !w-4.5" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#f0d77a]">Data Anda Aman & Terpercaya</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#e8dcc6]/85">
                Didukung teknologi modern untuk keamanan data anggota
              </p>
            </div>
          </div>

          <p className="text-center text-xs font-semibold italic tracking-wide text-[#d4af37]">
            “Satu Persaudaraan, Satu Perjuangan, Satu Tujuan.”
          </p>
        </div>
      </div>
    </div>
  )
}
