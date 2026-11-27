import React from 'react'

interface InfoPanelProps {
  /** Opsional: tombol CTA di bagian bawah panel (mis. di LandingPage) */
  ctaSlot?: React.ReactNode
}

export function InfoPanel({ ctaSlot }: InfoPanelProps) {
  return (
    <div className="flex w-full flex-col bg-[#3a080c] text-[#f8f4ec]">
      {/* ── Visual Banner Full-Bleed Responsif (.webp) ── */}
      <div className="relative w-full overflow-hidden bg-[#3a080c]">
        {/* Gambar khusus PC / Widescreen */}
        <img
          src="/images/bg-daftar-pc.webp"
          alt="Ikatan Persaudaraan 555 — Menyatukan Data, Menguatkan Persaudaraan"
          className="hidden h-auto w-full object-cover lg:block"
        />
        {/* Gambar khusus HP / Mobile Vertical */}
        <img
          src="/images/bg-daftar-hp.webp"
          alt="Ikatan Persaudaraan 555 — Menyatukan Data, Menguatkan Persaudaraan"
          className="block h-auto w-full object-cover lg:hidden"
        />
        {/* Gradasi halus di tepi bawah agar menyatu dengan latar #3a080c */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#3a080c] to-transparent"
        />
      </div>

      {/* CTA opsional (mis. tombol Daftar di LandingPage) */}
      {ctaSlot && (
        <div className="w-full bg-[#3a080c] px-4 py-6 sm:px-8">
          {ctaSlot}
        </div>
      )}
    </div>
  )
}
