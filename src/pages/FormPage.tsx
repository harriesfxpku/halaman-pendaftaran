import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Icon } from '../components/Icon'
import { InfoPanel } from '../components/InfoPanel'
import { PhotoUploadField } from '../components/PhotoUploadField'
import { SignatureCanvas, SignatureCanvasHandle } from '../components/SignatureCanvas'
import {
  getMasterJabatan,
  getWilayahByParent,
  getOccupiedSlotsByWilayahIds,
  checkSlotAvailability,
  submitPendaftaran,
  MasterJabatanItem,
  WilayahItem,
  DAFTAR_JABATAN_RESMI,
} from '../services/api'
import { getJabatanByTingkat } from '../services/jabatanConfig'
import { isSupabaseConfigured } from '../supabaseClient'

interface FormPageProps {
  onBack: () => void
}

type TingkatPengurus = 'DPD' | 'DPC' | 'DPS' | 'DPSS'

interface FormValues {
  nama_lengkap: string
  alamat: string
  nik: string
  no_hp: string
  usaha: string
  tingkat_pengurus: TingkatPengurus | ''
  provinsi_id: string
  kabupaten_id: string
  kecamatan_id: string
  desa_id: string
  jabatan_id: string
  pernyataan_disetujui: boolean
}

const TINGKAT_OPTIONS: { value: TingkatPengurus; label: string; desc: string }[] = [
  { value: 'DPD', label: 'DPD', desc: 'Dewan Pimpinan Daerah (Tingkat Provinsi)' },
  { value: 'DPC', label: 'DPC', desc: 'Dewan Pimpinan Cabang (Tingkat Kabupaten / Kota)' },
  { value: 'DPS', label: 'DPS', desc: 'Dewan Pimpinan Sektor (Tingkat Kecamatan)' },
  { value: 'DPSS', label: 'DPSS', desc: 'Dewan Pimpinan Sektor Satuan (Tingkat Desa / Kelurahan)' },
]

export function FormPage({ onBack }: FormPageProps) {
  // Form state
  const [values, setValues] = useState<FormValues>({
    nama_lengkap: '',
    alamat: '',
    nik: '',
    no_hp: '',
    usaha: '',
    tingkat_pengurus: 'DPSS', // Default yang umum
    provinsi_id: '',
    kabupaten_id: '',
    kecamatan_id: '',
    desa_id: '',
    jabatan_id: '',
    pernyataan_disetujui: false,
  })

  // File states
  const [fotoDiri, setFotoDiri] = useState<File | null>(null)
  const [fotoKtp, setFotoKtp] = useState<File | null>(null)
  const [tandaTangan, setTandaTangan] = useState<File | null>(null)
  const signatureRef = useRef<SignatureCanvasHandle | null>(null)

  // Master data states
  const [jabatanList, setJabatanList] = useState<MasterJabatanItem[]>([])
  const [loadingJabatan, setLoadingJabatan] = useState(false)
  const [errorJabatan, setErrorJabatan] = useState<string | null>(null)

  // Wilayah bertingkat states
  const [provinsiList, setProvinsiList] = useState<WilayahItem[]>([])
  const [kabupatenList, setKabupatenList] = useState<WilayahItem[]>([])
  const [kecamatanList, setKecamatanList] = useState<WilayahItem[]>([])
  const [desaList, setDesaList] = useState<WilayahItem[]>([])

  const [loadingProvinsi, setLoadingProvinsi] = useState(false)
  const [loadingKabupaten, setLoadingKabupaten] = useState(false)
  const [loadingKecamatan, setLoadingKecamatan] = useState(false)
  const [loadingDesa, setLoadingDesa] = useState(false)

  const [errorProvinsi, setErrorProvinsi] = useState<string | null>(null)
  const [errorKabupaten, setErrorKabupaten] = useState<string | null>(null)
  const [errorKecamatan, setErrorKecamatan] = useState<string | null>(null)
  const [errorDesa, setErrorDesa] = useState<string | null>(null)

  // Kuota slot terisi per wilayah_id -> array jabatan_id
  const [occupiedSlotsByWilayah, setOccupiedSlotsByWilayah] = useState<Record<string, string[]>>({})
  const [loadingQuota, setLoadingQuota] = useState(false)

  // Submission & Validation states
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitResultData, setSubmitResultData] = useState<any>(null)

  // Muat master_jabatan & provinsi saat komponen dimount
  useEffect(() => {
    loadJabatan()
    loadProvinsi()
  }, [])

  const loadJabatan = async () => {
    setLoadingJabatan(true)
    setErrorJabatan(null)
    const res = await getMasterJabatan()
    setLoadingJabatan(false)
    if (res.error) {
      setErrorJabatan(res.error)
      // Buat fallback terstruktur dari 17 jabatan resmi jika tabel kosong/gagal
      if (res.data.length === 0) {
        const fallback: MasterJabatanItem[] = DAFTAR_JABATAN_RESMI.map((name, idx) => ({
          id: idx + 1,
          nama_jabatan: name,
          urutan: idx + 1,
          status_aktif: true,
        }))
        setJabatanList(fallback)
      }
    } else {
      setJabatanList(res.data)
    }
  }

  const refreshOccupiedSlots = async (wilayahIds: (number | string)[]) => {
    if (wilayahIds.length === 0) return
    setLoadingQuota(true)
    const res = await getOccupiedSlotsByWilayahIds(wilayahIds)
    setLoadingQuota(false)
    if (!res.error) {
      setOccupiedSlotsByWilayah((prev) => ({ ...prev, ...res.data }))
    }
  }

  const loadProvinsi = async () => {
    setLoadingProvinsi(true)
    setErrorProvinsi(null)
    const res = await getWilayahByParent(null, 'PROV')
    setLoadingProvinsi(false)
    if (res.error) {
      setErrorProvinsi(res.error)
    } else {
      setProvinsiList(res.data)
      if (res.data.length > 0) {
        refreshOccupiedSlots(res.data.map((p) => p.id))
      }
    }
  }

  // Effect saat provinsi_id berubah: load kabupaten & reset level di bawahnya
  useEffect(() => {
    setKabupatenList([])
    setKecamatanList([])
    setDesaList([])
    setValues((prev) => ({
      ...prev,
      kabupaten_id: '',
      kecamatan_id: '',
      desa_id: '',
    }))

    if (!values.provinsi_id) return

    const loadKabupaten = async () => {
      setLoadingKabupaten(true)
      setErrorKabupaten(null)
      const res = await getWilayahByParent(values.provinsi_id, 'KAB')
      setLoadingKabupaten(false)
      if (res.error) {
        setErrorKabupaten(res.error)
      } else {
        setKabupatenList(res.data)
        if (res.data.length > 0) {
          refreshOccupiedSlots(res.data.map((k) => k.id))
        }
      }
    }
    loadKabupaten()
  }, [values.provinsi_id])

  // Effect saat kabupaten_id berubah: load kecamatan & reset di bawahnya
  useEffect(() => {
    setKecamatanList([])
    setDesaList([])
    setValues((prev) => ({
      ...prev,
      kecamatan_id: '',
      desa_id: '',
    }))

    if (!values.kabupaten_id) return

    const loadKecamatan = async () => {
      setLoadingKecamatan(true)
      setErrorKecamatan(null)
      const res = await getWilayahByParent(values.kabupaten_id, 'KEC')
      setLoadingKecamatan(false)
      if (res.error) {
        setErrorKecamatan(res.error)
      } else {
        setKecamatanList(res.data)
        if (res.data.length > 0) {
          refreshOccupiedSlots(res.data.map((kc) => kc.id))
        }
      }
    }
    loadKecamatan()
  }, [values.kabupaten_id])

  // Effect saat kecamatan_id berubah: load desa & reset desa_id
  useEffect(() => {
    setDesaList([])
    setValues((prev) => ({
      ...prev,
      desa_id: '',
    }))

    if (!values.kecamatan_id) return

    const loadDesa = async () => {
      setLoadingDesa(true)
      setErrorDesa(null)
      const res = await getWilayahByParent(values.kecamatan_id, 'DESA')
      setLoadingDesa(false)
      if (res.error) {
        setErrorDesa(res.error)
      } else {
        setDesaList(res.data)
        if (res.data.length > 0) {
          refreshOccupiedSlots(res.data.map((d) => d.id))
        }
      }
    }
    loadDesa()
  }, [values.kecamatan_id])

  // Hitung wilayah_id level terakhir berdasarkan tingkat_pengurus
  const getSelectedWilayahId = (): string => {
    const { tingkat_pengurus, provinsi_id, kabupaten_id, kecamatan_id, desa_id } = values
    if (tingkat_pengurus === 'DPD') return provinsi_id
    if (tingkat_pengurus === 'DPC') return kabupaten_id
    if (tingkat_pengurus === 'DPS') return kecamatan_id
    if (tingkat_pengurus === 'DPSS') return desa_id
    return ''
  }

  const selectedWilayahId = getSelectedWilayahId()
  const jabatanListForLevel = useMemo(
    () => getJabatanByTingkat(jabatanList, values.tingkat_pengurus),
    [jabatanList, values.tingkat_pengurus],
  )
  const allowedJabatanIds = new Set(
    jabatanListForLevel.map((jabatan) => String(jabatan.id)),
  )
  const totalJabatanCount = jabatanListForLevel.length
  const invalidDpssJabatanConfig =
    values.tingkat_pengurus === 'DPSS' && totalJabatanCount !== 7

  const getOccupiedSet = (wilayahId: string | number): Set<string> => {
    if (!wilayahId) return new Set()
    return new Set(
      (occupiedSlotsByWilayah[String(wilayahId)] || []).filter((id) =>
        allowedJabatanIds.has(String(id)),
      ),
    )
  }

  const isWilayahFull = (wilayahId: string | number): boolean => {
    if (!wilayahId || totalJabatanCount === 0) return false
    return getOccupiedSet(wilayahId).size >= totalJabatanCount
  }

  const occupiedJabatanSet = getOccupiedSet(selectedWilayahId)
  const isSelectedWilayahFull = Boolean(selectedWilayahId) && isWilayahFull(selectedWilayahId)

  const isAllFormasiFull = (() => {
    if (totalJabatanCount === 0) return false
    if (values.tingkat_pengurus === 'DPD') {
      return provinsiList.length > 0 && provinsiList.every((p) => isWilayahFull(p.id))
    }
    if (values.tingkat_pengurus === 'DPC') {
      return Boolean(values.provinsi_id) && kabupatenList.length > 0 && kabupatenList.every((k) => isWilayahFull(k.id))
    }
    if (values.tingkat_pengurus === 'DPS') {
      return Boolean(values.kabupaten_id) && kecamatanList.length > 0 && kecamatanList.every((kc) => isWilayahFull(kc.id))
    }
    if (values.tingkat_pengurus === 'DPSS') {
      return Boolean(values.kecamatan_id) && desaList.length > 0 && desaList.every((d) => isWilayahFull(d.id))
    }
    return false
  })()

  // Kosongkan jabatan_id jika ternyata jabatan tersebut sudah terisi pada wilayah terpilih
  useEffect(() => {
    if (
      values.jabatan_id &&
      (!allowedJabatanIds.has(String(values.jabatan_id)) ||
        occupiedJabatanSet.has(String(values.jabatan_id)))
    ) {
      setValues((prev) => ({ ...prev, jabatan_id: '' }))
    }
  }, [values.jabatan_id, selectedWilayahId, occupiedSlotsByWilayah, jabatanListForLevel])

  // Handle input teks umum
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target

    if (name === 'nik') {
      // Hanya izinkan angka, maksimal 16 digit
      const numeric = value.replace(/\D/g, '').slice(0, 16)
      setValues((prev) => ({ ...prev, [name]: numeric }))
      if (errors[name]) {
        setErrors((prev) => {
          const update = { ...prev }
          delete update[name]
          return update
        })
      }
      return
    }

    if (name === 'no_hp') {
      // Izinkan angka, simbol +, spasi, dash
      const sanitized = value.replace(/[^\d+ -]/g, '').slice(0, 20)
      setValues((prev) => ({ ...prev, [name]: sanitized }))
      if (errors[name]) {
        setErrors((prev) => {
          const update = { ...prev }
          delete update[name]
          return update
        })
      }
      return
    }

    setValues((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => {
        const update = { ...prev }
        delete update[name]
        return update
      })
    }
  }

  // Validasi seluruh bagian formulir
  const validate = async (): Promise<boolean> => {
    const newErrors: Record<string, string> = {}

    // Bagian 1: Identitas
    if (!values.nama_lengkap.trim()) {
      newErrors.nama_lengkap = 'Nama lengkap wajib diisi.'
    }
    if (!values.alamat.trim()) {
      newErrors.alamat = 'Alamat domisili wajib diisi.'
    }
    if (!values.nik.trim()) {
      newErrors.nik = 'Nomor NIK KTP wajib diisi.'
    } else if (values.nik.length !== 16) {
      newErrors.nik = `Nomor NIK harus tepat 16 digit angka (saat ini ${values.nik.length} digit).`
    }
    if (!values.no_hp.trim()) {
      newErrors.no_hp = 'Nomor HP / WhatsApp aktif wajib diisi.'
    } else if (values.no_hp.replace(/\D/g, '').length < 10) {
      newErrors.no_hp = 'Nomor HP minimal 10 digit angka.'
    }
    if (!values.usaha.trim()) {
      newErrors.usaha = 'Bidang usaha atau pekerjaan wajib diisi.'
    }

    // Bagian 2: Tingkat & Wilayah
    if (!values.tingkat_pengurus) {
      newErrors.tingkat_pengurus = 'Pilih tingkat kepengurusan.'
    }
    if (!values.provinsi_id) {
      newErrors.provinsi_id = 'Pilih Provinsi terlebih dahulu.'
    } else if (values.tingkat_pengurus === 'DPC' && !values.kabupaten_id) {
      newErrors.kabupaten_id = 'Pilih Kabupaten / Kota.'
    } else if (values.tingkat_pengurus === 'DPS') {
      if (!values.kabupaten_id) newErrors.kabupaten_id = 'Pilih Kabupaten / Kota.'
      if (!values.kecamatan_id) newErrors.kecamatan_id = 'Pilih Kecamatan.'
    } else if (values.tingkat_pengurus === 'DPSS') {
      if (!values.kabupaten_id) newErrors.kabupaten_id = 'Pilih Kabupaten / Kota.'
      if (!values.kecamatan_id) newErrors.kecamatan_id = 'Pilih Kecamatan.'
      if (!values.desa_id) newErrors.desa_id = 'Pilih Desa / Kelurahan.'
    }

    // Bagian 3: Jabatan
    if (!values.jabatan_id) {
      newErrors.jabatan_id = 'Pilih jabatan yang diajukan.'
    }

    // Bagian 4: Dokumen
    if (!fotoDiri) {
      newErrors.foto_diri = 'Foto diri (pasfoto/formal) wajib diunggah.'
    }
    if (!fotoKtp) {
      newErrors.foto_ktp = 'Foto e-KTP asli wajib diunggah.'
    }

    // Bagian 5: Pernyataan
    if (!values.pernyataan_disetujui) {
      newErrors.pernyataan_disetujui = 'Anda wajib menyetujui seluruh ketentuan pernyataan di atas.'
    }

    // Bagian 6: Tanda Tangan
    let currentSignature = tandaTangan
    if (!currentSignature && signatureRef.current) {
      currentSignature = await signatureRef.current.getFile()
      if (currentSignature) {
        setTandaTangan(currentSignature)
      }
    }

    if (!currentSignature || signatureRef.current?.isEmpty()) {
      newErrors.tanda_tangan = 'Tanda tangan digital wajib dibubuhkan pada area canvas.'
    }

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      // Scroll ke bagian error pertama
      const firstErrorKey = Object.keys(newErrors)[0]
      const el = document.getElementById(`field-${firstErrorKey}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      return false
    }

    return true
  }

  // Handle Kirim Berkas
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    const isValid = await validate()
    if (!isValid) return

    // Ambil tanda tangan terbaru dari canvas
    let sigFile = tandaTangan
    if (signatureRef.current) {
      const generated = await signatureRef.current.getFile()
      if (generated) sigFile = generated
    }

    if (!sigFile || !fotoDiri || !fotoKtp) {
      setSubmitError('Pastikan dokumen foto diri, foto KTP, dan tanda tangan lengkap.')
      return
    }

    const lastWilayahId = getSelectedWilayahId()
    if (!lastWilayahId) {
      setSubmitError('ID Wilayah belum terpilih secara lengkap sesuai tingkat kepengurusan.')
      return
    }

    if (isAllFormasiFull || isSelectedWilayahFull) {
      setSubmitError('Seluruh formasi jabatan pada wilayah ini sudah penuh. Pendaftaran baru tidak dapat dikirim.')
      return
    }

    setIsSubmitting(true)

    // Validasi ulang ketersediaan slot tepat sebelum pengiriman / INSERT
    const slotCheck = await checkSlotAvailability(lastWilayahId, values.jabatan_id)
    if (!slotCheck.available) {
      await refreshOccupiedSlots([lastWilayahId])
      setValues((prev) => ({ ...prev, jabatan_id: '' }))
      setIsSubmitting(false)
      setSubmitError(
        'Maaf, posisi jabatan pada wilayah tersebut baru saja terisi oleh pendaftar lain. Silakan pilih jabatan atau wilayah lain yang masih tersedia.'
      )
      return
    }

    // Susun FormData (multipart/form-data) dengan mempertahankan nama field
    const formData = new FormData()
    formData.append('nama_lengkap', values.nama_lengkap.trim())
    formData.append('alamat', values.alamat.trim())
    formData.append('nik', values.nik.trim())
    formData.append('no_hp', values.no_hp.trim())
    formData.append('usaha', values.usaha.trim())
    formData.append('tingkat_pengurus', values.tingkat_pengurus)
    formData.append('wilayah_id', String(lastWilayahId))
    formData.append('jabatan_id', String(values.jabatan_id))
    formData.append('pernyataan_disetujui', 'true')
    formData.append('foto_diri', fotoDiri, fotoDiri.name || 'foto_diri.jpg')
    formData.append('foto_ktp', fotoKtp, fotoKtp.name || 'foto_ktp.jpg')
    formData.append('tanda_tangan', sigFile, 'tanda_tangan.png')

    try {
      const result = await submitPendaftaran(formData)

      if (result.success) {
        setSubmitSuccess(true)
        setSubmitResultData(result.data)
      } else {
        setSubmitError(result.message || 'Gagal mengirim berkas ke server. Silakan coba beberapa saat lagi.')
      }
    } catch (err: any) {
      console.error('Submit error:', err)
      setSubmitError(err.message || 'Terjadi gangguan jaringan saat pengiriman formulir.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#3a080c] font-sans text-[#f8f4ec] selection:bg-[#d4af37] selection:text-[#3a080c]">
      {/* ── Sticky Header ── */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#d4af37]/25 bg-[#240407]/95 px-4 py-3 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4af37]/50 bg-[#3a080c] text-[#d4af37]">
            <Icon name="shield" className="!h-5 !w-5" />
          </span>
          <div>
            <div className="text-sm font-bold tracking-[.08em] text-white">
              IP 555<span className="ml-0.5 text-[#d4af37]">.</span>
            </div>
            <div className="text-[9px] tracking-[.2em] text-[#f0d77a]/80">PENDAFTARAN PENGURUS</div>
          </div>
        </div>

        {/* Tombol KELUAR */}
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-10 items-center gap-2 rounded-lg border border-[#d4af37]/40 bg-[#3a080c] px-4 text-xs font-semibold text-[#f0d77a] transition hover:border-[#d4af37] hover:bg-[#541016] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
          aria-label="Keluar dan kembali ke halaman utama"
        >
          <Icon name="arrow" className="!h-3.5 !w-3.5 rotate-180 text-[#d4af37]" />
          <span>KELUAR</span>
        </button>
      </header>

      {/* ── Split-Screen (PC) / Stacked Layout (Mobile) ── */}
      <div className="flex w-full flex-col lg:flex-row lg:items-stretch">
        {/* Panel Kiri / Atas: Visual Full-Bleed tanpa teks duplikat */}
        <aside className="w-full shrink-0 border-b border-[#d4af37]/25 bg-[#3a080c] lg:sticky lg:top-[61px] lg:max-h-[calc(100vh-61px)] lg:w-[45%] lg:overflow-y-auto lg:border-b-0 lg:border-r lg:border-[#d4af37]/25 xl:w-[44%]">
          <InfoPanel />
        </aside>

        {/* Panel Kanan / Bawah: Area Formulir Pendaftaran */}
        <main className="w-full flex-1 bg-[#240407]/60 px-4 py-6 pb-16 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          <div className="mx-auto max-w-2xl">
            {/* Banner konfigurasi Supabase jika belum lengkap */}
            {!isSupabaseConfigured && (
              <div className="mb-6 rounded-xl border border-amber-400/40 bg-amber-950/60 p-4 text-xs text-amber-100">
                <div className="flex items-start gap-2.5">
                  <Icon name="info" className="mt-0.5 shrink-0 !h-4 !w-4 text-amber-300" />
                  <div>
                    <p className="font-semibold text-amber-50">Koneksi Supabase Belum Dikonfigurasi Lengkap</p>
                    <p className="mt-1 leading-5 text-amber-100/85">
                      Variabel <code className="font-mono text-amber-200">VITE_SUPABASE_URL</code> dan{' '}
                      <code className="font-mono text-amber-200">VITE_SUPABASE_ANON_KEY</code> di file{' '}
                      <code className="font-mono text-amber-200">.env.local</code> belum diisi dengan kredensial aktif.
                      Dropdown wilayah dan pengiriman data akan menggunakan mode proteksi aman.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Header Formulir */}
            <div className="mb-6 text-center sm:mb-8">
              <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/40 bg-[#3a080c] px-4 py-1 text-xs font-medium text-[#f0d77a]">
                <Icon name="file" className="!h-3.5 !w-3.5 text-[#d4af37]" />
                Pendaftaran Mandiri · Terbuka untuk Umum
              </div>
              <h1 className="text-xl font-extrabold uppercase tracking-tight text-white sm:text-2xl">
                FORMULIR PERMOHONAN PENGURUS
              </h1>
              <p className="mt-1 text-sm font-semibold tracking-wide text-[#d4af37] sm:text-base">
                IKATAN PERSAUDARAAN LIMA LIMA LIMA
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#e8dcc6]/85 sm:text-sm">
                Silakan lengkapi formulir pendaftaran calon pengurus berikut dengan data yang sah dan akurat.
              </p>
            </div>

            {/* Modal Sukses */}
            {submitSuccess ? (
              <div className="rounded-2xl border border-[#d4af37]/50 bg-white p-6 text-center text-slate-800 shadow-2xl sm:p-10">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#d4af37] bg-[#3a080c] text-[#d4af37]">
                  <Icon name="check" className="!h-8 !w-8" />
                </div>
                <h2 className="text-xl font-bold text-[#3a080c] sm:text-2xl">
                  Berkas Pendaftaran Berhasil Dikirim!
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Terima kasih atas permohonan pendaftaran Anda sebagai pengurus{' '}
                  <span className="font-semibold text-[#3a080c]">Ikatan Persaudaraan Lima Lima Lima</span>.
                </p>
                <div className="mx-auto mt-6 max-w-md space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-600">
                  <p className="flex justify-between border-b border-slate-200 pb-2">
                    <span>Nama Pemohon:</span>
                    <span className="font-semibold text-[#3a080c]">{values.nama_lengkap}</span>
                  </p>
                  <p className="flex justify-between border-b border-slate-200 pb-2">
                    <span>NIK:</span>
                    <span className="font-mono font-semibold text-slate-800">{values.nik}</span>
                  </p>
                  <p className="flex justify-between border-b border-slate-200 pb-2">
                    <span>Tingkat Kepengurusan:</span>
                    <span className="font-bold text-[#3a080c]">{values.tingkat_pengurus}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Status Proses:</span>
                    <span className="font-semibold text-emerald-700">Menunggu Tinjauan Verifikator</span>
                  </p>
                </div>
                <p className="mt-6 text-xs text-slate-500">
                  Tim kepengurusan akan meninjau berkas identitas dan kesediaan Anda. Pastikan nomor HP aktif.
                </p>
                <div className="mt-8 flex justify-center gap-4">
                  <button
                    type="button"
                    onClick={onBack}
                    className="flex min-h-12 items-center gap-2 rounded-xl border border-[#d4af37] bg-[#3a080c] px-6 text-sm font-bold text-[#f0d77a] transition hover:bg-[#541016] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
                  >
                    <Icon name="arrow" className="!h-4 !w-4 rotate-180" />
                    Kembali ke Beranda
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {/* ── BAGIAN 1: IDENTITAS PEMOHON ── */}
                <section
                  id="field-nama_lengkap"
                  className="rounded-2xl border border-[#d4af37]/35 bg-white p-5 text-slate-800 shadow-xl sm:p-7"
                  aria-labelledby="section-1-heading"
                >
                  <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3a080c] text-xs font-bold text-[#d4af37]">
                      1
                    </span>
                    <div>
                      <h2 id="section-1-heading" className="text-base font-bold text-[#3a080c]">
                        Identitas Pemohon
                      </h2>
                      <p className="text-xs text-slate-500">Data diri wajib sesuai kartu tanda penduduk (e-KTP)</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Nama Lengkap */}
                    <div>
                      <label htmlFor="input-nama_lengkap" className="block text-xs font-semibold text-[#3a080c]">
                        Nama Lengkap <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="input-nama_lengkap"
                        name="nama_lengkap"
                        type="text"
                        value={values.nama_lengkap}
                        onChange={handleInputChange}
                        placeholder="Masukkan nama lengkap sesuai KTP"
                        className={`mt-1.5 min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                          errors.nama_lengkap ? 'border-red-500' : 'border-slate-300'
                        }`}
                      />
                      {errors.nama_lengkap && (
                        <p className="mt-1 text-xs font-medium text-red-600">{errors.nama_lengkap}</p>
                      )}
                    </div>

                    {/* Nomor NIK */}
                    <div id="field-nik">
                      <label htmlFor="input-nik" className="block text-xs font-semibold text-[#3a080c]">
                        Nomor Induk Kependudukan (NIK) <span className="text-red-600">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="input-nik"
                          name="nik"
                          type="text"
                          inputMode="numeric"
                          maxLength={16}
                          value={values.nik}
                          onChange={handleInputChange}
                          placeholder="16 digit nomor NIK sesuai KTP"
                          className={`min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 pr-16 font-mono text-sm tracking-wider text-slate-900 placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                            errors.nik ? 'border-red-500' : 'border-slate-300'
                          }`}
                        />
                        <span className="absolute right-3 top-3 text-[11px] font-mono text-slate-500">
                          {values.nik.length}/16
                        </span>
                      </div>
                      {errors.nik ? (
                        <p className="mt-1 text-xs font-medium text-red-600">{errors.nik}</p>
                      ) : (
                        <p className="mt-1 text-[11px] text-slate-500">Wajib 16 digit angka resmi KTP.</p>
                      )}
                    </div>

                    {/* Alamat Domisili */}
                    <div id="field-alamat">
                      <label htmlFor="input-alamat" className="block text-xs font-semibold text-[#3a080c]">
                        Alamat Domisili Lengkap <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        id="input-alamat"
                        name="alamat"
                        rows={3}
                        value={values.alamat}
                        onChange={handleInputChange}
                        placeholder="Nama jalan, nomor rumah, RT/RW, lingkungan domisili"
                        className={`mt-1.5 w-full rounded-lg border bg-slate-50/70 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                          errors.alamat ? 'border-red-500' : 'border-slate-300'
                        }`}
                      />
                      {errors.alamat && <p className="mt-1 text-xs font-medium text-red-600">{errors.alamat}</p>}
                    </div>

                    {/* Dua Kolom: No HP & Usaha */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div id="field-no_hp">
                        <label htmlFor="input-no_hp" className="block text-xs font-semibold text-[#3a080c]">
                          Nomor HP / WhatsApp <span className="text-red-600">*</span>
                        </label>
                        <input
                          id="input-no_hp"
                          name="no_hp"
                          type="tel"
                          value={values.no_hp}
                          onChange={handleInputChange}
                          placeholder="Contoh: 081234567890"
                          className={`mt-1.5 min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                            errors.no_hp ? 'border-red-500' : 'border-slate-300'
                          }`}
                        />
                        {errors.no_hp && <p className="mt-1 text-xs font-medium text-red-600">{errors.no_hp}</p>}
                      </div>

                      <div id="field-usaha">
                        <label htmlFor="input-usaha" className="block text-xs font-semibold text-[#3a080c]">
                          Usaha / Pekerjaan <span className="text-red-600">*</span>
                        </label>
                        <input
                          id="input-usaha"
                          name="usaha"
                          type="text"
                          value={values.usaha}
                          onChange={handleInputChange}
                          placeholder="Bidang usaha atau mata pencaharian"
                          className={`mt-1.5 min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                            errors.usaha ? 'border-red-500' : 'border-slate-300'
                          }`}
                        />
                        {errors.usaha && <p className="mt-1 text-xs font-medium text-red-600">{errors.usaha}</p>}
                      </div>
                    </div>
                  </div>
                </section>

                {/* ── BAGIAN 2: TINGKAT & WILAYAH KEPENGURUSAN ── */}
                <section
                  id="field-tingkat_pengurus"
                  className="rounded-2xl border border-[#d4af37]/35 bg-white p-5 text-slate-800 shadow-xl sm:p-7"
                  aria-labelledby="section-2-heading"
                >
                  <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3a080c] text-xs font-bold text-[#d4af37]">
                      2
                    </span>
                    <div>
                      <h2 id="section-2-heading" className="text-base font-bold text-[#3a080c]">
                        Tingkat & Wilayah Kepengurusan
                      </h2>
                      <p className="text-xs text-slate-500">
                        Pilih tingkatan dan wilayah bertingkat berdasarkan database resmi
                      </p>
                    </div>
                  </div>

                  {/* Radio Tingkat Pengurus */}
                  <div className="mb-6">
                    <label className="mb-2 block text-xs font-semibold text-[#3a080c]">
                      Pilih Tingkat Kepengurusan <span className="text-red-600">*</span>
                    </label>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {TINGKAT_OPTIONS.map((opt) => (
                        <label
                          key={opt.value}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                            values.tingkat_pengurus === opt.value
                              ? 'border-[#3a080c] bg-[#3a080c]/[0.04] ring-2 ring-[#d4af37]/60'
                              : 'border-slate-200 bg-slate-50/60 hover:border-[#d4af37]/60 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="tingkat_pengurus"
                            value={opt.value}
                            checked={values.tingkat_pengurus === opt.value}
                            onChange={() => {
                              setValues((prev) => ({
                                ...prev,
                                tingkat_pengurus: opt.value,
                              }))
                            }}
                            className="mt-0.5 h-4 w-4 accent-[#3a080c]"
                          />
                          <div className="min-w-0">
                            <span className="block text-sm font-bold text-[#3a080c]">{opt.label}</span>
                            <span className="mt-0.5 block text-xs text-slate-600">{opt.desc}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                    {errors.tingkat_pengurus && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.tingkat_pengurus}</p>
                    )}
                  </div>

                  {/* Dropdown Wilayah Bertingkat */}
                  <div className="space-y-4">
                    {/* 1. Provinsi (Diperlukan oleh DPD, DPC, DPS, DPSS) */}
                    <div id="field-provinsi_id">
                      <div className="flex items-center justify-between">
                        <label htmlFor="select-provinsi" className="text-xs font-semibold text-[#3a080c]">
                          Provinsi <span className="text-red-600">*</span>
                        </label>
                        {loadingProvinsi && (
                          <span className="animate-pulse text-[11px] font-medium text-[#a8861e]">
                            Memuat data provinsi...
                          </span>
                        )}
                      </div>
                      <select
                        id="select-provinsi"
                        name="provinsi_id"
                        value={values.provinsi_id}
                        onChange={handleInputChange}
                        disabled={loadingProvinsi}
                        className={`mt-1.5 min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                          errors.provinsi_id ? 'border-red-500' : 'border-slate-300'
                        }`}
                      >
                        <option value="">-- Pilih Provinsi --</option>
                        {provinsiList.map((p) => {
                          const full = values.tingkat_pengurus === 'DPD' && isWilayahFull(p.id)
                          return (
                            <option key={p.id} value={p.id} disabled={full}>
                              {p.nama}{full ? ' (Formasi Penuh)' : ''}
                            </option>
                          )
                        })}
                      </select>
                      {errorProvinsi && (
                        <p className="mt-1 text-xs text-amber-700">
                          Info: {errorProvinsi}. Pastikan tabel wilayah tersedia di Supabase.
                        </p>
                      )}
                      {errors.provinsi_id && (
                        <p className="mt-1 text-xs font-medium text-red-600">{errors.provinsi_id}</p>
                      )}
                    </div>

                    {/* 2. Kabupaten / Kota (Diperlukan oleh DPC, DPS, DPSS) */}
                    {['DPC', 'DPS', 'DPSS'].includes(values.tingkat_pengurus) && (
                      <div id="field-kabupaten_id">
                        <div className="flex items-center justify-between">
                          <label htmlFor="select-kabupaten" className="text-xs font-semibold text-[#3a080c]">
                            Kabupaten / Kota <span className="text-red-600">*</span>
                          </label>
                          {loadingKabupaten && (
                            <span className="animate-pulse text-[11px] font-medium text-[#a8861e]">
                              Memuat data kabupaten...
                            </span>
                          )}
                        </div>
                        <select
                          id="select-kabupaten"
                          name="kabupaten_id"
                          value={values.kabupaten_id}
                          onChange={handleInputChange}
                          disabled={!values.provinsi_id || loadingKabupaten}
                          className={`mt-1.5 min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 text-sm text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                            errors.kabupaten_id ? 'border-red-500' : 'border-slate-300'
                          }`}
                        >
                          <option value="">
                            {!values.provinsi_id ? '-- Pilih Provinsi terlebih dahulu --' : '-- Pilih Kabupaten / Kota --'}
                          </option>
                          {kabupatenList.map((k) => {
                            const full = values.tingkat_pengurus === 'DPC' && isWilayahFull(k.id)
                            return (
                              <option key={k.id} value={k.id} disabled={full}>
                                {k.nama}{full ? ' (Formasi Penuh)' : ''}
                              </option>
                            )
                          })}
                        </select>
                        {errorKabupaten && <p className="mt-1 text-xs text-amber-700">{errorKabupaten}</p>}
                        {errors.kabupaten_id && (
                          <p className="mt-1 text-xs font-medium text-red-600">{errors.kabupaten_id}</p>
                        )}
                      </div>
                    )}

                    {/* 3. Kecamatan (Diperlukan oleh DPS, DPSS) */}
                    {['DPS', 'DPSS'].includes(values.tingkat_pengurus) && (
                      <div id="field-kecamatan_id">
                        <div className="flex items-center justify-between">
                          <label htmlFor="select-kecamatan" className="text-xs font-semibold text-[#3a080c]">
                            Kecamatan <span className="text-red-600">*</span>
                          </label>
                          {loadingKecamatan && (
                            <span className="animate-pulse text-[11px] font-medium text-[#a8861e]">
                              Memuat data kecamatan...
                            </span>
                          )}
                        </div>
                        <select
                          id="select-kecamatan"
                          name="kecamatan_id"
                          value={values.kecamatan_id}
                          onChange={handleInputChange}
                          disabled={!values.kabupaten_id || loadingKecamatan}
                          className={`mt-1.5 min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 text-sm text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                            errors.kecamatan_id ? 'border-red-500' : 'border-slate-300'
                          }`}
                        >
                          <option value="">
                            {!values.kabupaten_id
                              ? '-- Pilih Kabupaten terlebih dahulu --'
                              : '-- Pilih Kecamatan --'}
                          </option>
                          {kecamatanList.map((kc) => {
                            const full = values.tingkat_pengurus === 'DPS' && isWilayahFull(kc.id)
                            return (
                              <option key={kc.id} value={kc.id} disabled={full}>
                                {kc.nama}{full ? ' (Formasi Penuh)' : ''}
                              </option>
                            )
                          })}
                        </select>
                        {errorKecamatan && <p className="mt-1 text-xs text-amber-700">{errorKecamatan}</p>}
                        {errors.kecamatan_id && (
                          <p className="mt-1 text-xs font-medium text-red-600">{errors.kecamatan_id}</p>
                        )}
                      </div>
                    )}

                    {/* 4. Desa / Kelurahan (Diperlukan oleh DPSS) */}
                    {values.tingkat_pengurus === 'DPSS' && (
                      <div id="field-desa_id">
                        <div className="flex items-center justify-between">
                          <label htmlFor="select-desa" className="text-xs font-semibold text-[#3a080c]">
                            Desa / Kelurahan <span className="text-red-600">*</span>
                          </label>
                          {loadingDesa && (
                            <span className="animate-pulse text-[11px] font-medium text-[#a8861e]">
                              Memuat data desa...
                            </span>
                          )}
                        </div>
                        <select
                          id="select-desa"
                          name="desa_id"
                          value={values.desa_id}
                          onChange={handleInputChange}
                          disabled={!values.kecamatan_id || loadingDesa}
                          className={`mt-1.5 min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 text-sm text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                            errors.desa_id ? 'border-red-500' : 'border-slate-300'
                          }`}
                        >
                          <option value="">
                            {!values.kecamatan_id
                              ? '-- Pilih Kecamatan terlebih dahulu --'
                              : '-- Pilih Desa / Kelurahan --'}
                          </option>
                          {desaList.map((d) => {
                            const full = values.tingkat_pengurus === 'DPSS' && isWilayahFull(d.id)
                            return (
                              <option key={d.id} value={d.id} disabled={full}>
                                {d.nama}{full ? ' (Formasi Penuh)' : ''}
                              </option>
                            )
                          })}
                        </select>
                        {errorDesa && <p className="mt-1 text-xs text-amber-700">{errorDesa}</p>}
                        {errors.desa_id && (
                          <p className="mt-1 text-xs font-medium text-red-600">{errors.desa_id}</p>
                        )}
                      </div>
                    )}
                  </div>
                </section>

                {/* ── BAGIAN 3: JABATAN YANG DIAJUKAN ── */}
                <section
                  id="field-jabatan_id"
                  className="rounded-2xl border border-[#d4af37]/35 bg-white p-5 text-slate-800 shadow-xl sm:p-7"
                  aria-labelledby="section-3-heading"
                >
                  <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3a080c] text-xs font-bold text-[#d4af37]">
                      3
                    </span>
                    <div>
                      <h2 id="section-3-heading" className="text-base font-bold text-[#3a080c]">
                        Jabatan yang Diajukan
                      </h2>
                      <p className="text-xs text-slate-500">
                        Pilih posisi jabatan resmi pada struktur kepengurusan Ikatan Persaudaraan Lima Lima Lima
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="select-jabatan" className="text-xs font-semibold text-[#3a080c]">
                        Posisi / Jabatan <span className="text-red-600">*</span>
                      </label>
                      {(loadingJabatan || loadingQuota) && (
                        <span className="animate-pulse text-[11px] font-medium text-[#a8861e]">
                          {loadingJabatan ? 'Memuat master jabatan...' : 'Memeriksa ketersediaan kuota...'}
                        </span>
                      )}
                    </div>

                    <select
                      id="select-jabatan"
                      name="jabatan_id"
                      value={values.jabatan_id}
                      onChange={handleInputChange}
                      disabled={
                        loadingJabatan ||
                        invalidDpssJabatanConfig ||
                        isSelectedWilayahFull ||
                        isAllFormasiFull
                      }
                      className={`mt-1.5 min-h-11 w-full rounded-lg border bg-slate-50/70 px-3.5 text-sm text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 focus:border-[#d4af37] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#d4af37]/30 ${
                        errors.jabatan_id ? 'border-red-500' : 'border-slate-300'
                      }`}
                    >
                      <option value="">
                        {isSelectedWilayahFull
                          ? '-- Semua Jabatan di Wilayah Ini Sudah Terisi --'
                          : '-- Pilih Jabatan Resmi --'}
                      </option>
                      {jabatanListForLevel.map((j) => {
                        const isTaken = Boolean(selectedWilayahId) && occupiedJabatanSet.has(String(j.id))
                        return (
                          <option key={j.id} value={j.id} disabled={isTaken}>
                            {j.nama_jabatan}{isTaken ? ' (Sudah Terisi)' : ''}
                          </option>
                        )
                      })}
                    </select>

                    {selectedWilayahId && occupiedJabatanSet.size > 0 && !isSelectedWilayahFull && (
                      <p className="mt-1.5 text-[11px] font-medium text-[#3a080c]">
                        Kuota wilayah terpilih: {occupiedJabatanSet.size} dari {totalJabatanCount} jabatan sudah terisi
                        (termasuk pendaftar yang masih menunggu verifikasi).
                      </p>
                    )}

                    {invalidDpssJabatanConfig && (
                      <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                        Master jabatan DPSS belum lengkap. Pastikan tujuh posisi desa/kelurahan tersedia di database.
                      </p>
                    )}
                    {errorJabatan && (
                      <p className="mt-1 text-xs text-amber-700">
                        Catatan: Menampilkan daftar jabatan cadangan. ({errorJabatan})
                      </p>
                    )}
                    {errors.jabatan_id && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.jabatan_id}</p>
                    )}
                  </div>
                </section>

                {/* ── BAGIAN 4: DOKUMEN PEMOHON (FOTO DIRI & KTP) ── */}
                <section
                  id="field-foto_diri"
                  className="rounded-2xl border border-[#d4af37]/35 bg-white p-5 text-slate-800 shadow-xl sm:p-7"
                  aria-labelledby="section-4-heading"
                >
                  <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3a080c] text-xs font-bold text-[#d4af37]">
                      4
                    </span>
                    <div>
                      <h2 id="section-4-heading" className="text-base font-bold text-[#3a080c]">
                        Dokumen Pemohon
                      </h2>
                      <p className="text-xs text-slate-500">
                        Unggah pasfoto diri dan foto kartu identitas (JPG atau PNG, maks 5 MB per file)
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    {/* Foto Diri */}
                    <PhotoUploadField
                      label="Foto Diri"
                      description="Pasfoto formal / foto diri terbaru yang jelas menghadap depan."
                      file={fotoDiri}
                      onFileSelect={(f) => {
                        setFotoDiri(f)
                        if (errors.foto_diri) {
                          setErrors((prev) => {
                            const update = { ...prev }
                            delete update.foto_diri
                            return update
                          })
                        }
                      }}
                      error={errors.foto_diri}
                    />

                    {/* Foto KTP (Privat) */}
                    <div id="field-foto_ktp">
                      <PhotoUploadField
                        label="Foto KTP Asli"
                        description="Foto e-KTP tampak jelas dan tidak terpotong. Disimpan secara privat."
                        isPrivate={true}
                        file={fotoKtp}
                        onFileSelect={(f) => {
                          setFotoKtp(f)
                          if (errors.foto_ktp) {
                            setErrors((prev) => {
                              const update = { ...prev }
                              delete update.foto_ktp
                              return update
                            })
                          }
                        }}
                        error={errors.foto_ktp}
                      />
                    </div>
                  </div>
                </section>

                {/* ── BAGIAN 5: PERNYATAAN PEMOHON ── */}
                <section
                  id="field-pernyataan_disetujui"
                  className="rounded-2xl border border-[#d4af37]/35 bg-white p-5 text-slate-800 shadow-xl sm:p-7"
                  aria-labelledby="section-5-heading"
                >
                  <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3a080c] text-xs font-bold text-[#d4af37]">
                      5
                    </span>
                    <div>
                      <h2 id="section-5-heading" className="text-base font-bold text-[#3a080c]">
                        Pernyataan Kesediaan Calon Pengurus
                      </h2>
                      <p className="text-xs text-slate-500">
                        Ikatan Persaudaraan Lima Lima Lima
                      </p>
                    </div>
                  </div>

                  {/* Teks Pernyataan Lengkap */}
                  <div className="space-y-3 rounded-xl border border-[#d4af37]/40 bg-[#fdfaf2] p-4 text-xs leading-relaxed text-slate-700 sm:p-5">
                    <p className="font-semibold text-[#3a080c]">
                      Dengan ini saya menyatakan bersedia dan berkomitmen untuk menjadi Pengurus Ikatan Persaudaraan Lima Lima Lima dengan ketentuan sebagai berikut:
                    </p>
                    <ol className="list-decimal space-y-2 pl-4 text-slate-700">
                      <li>
                        <strong className="text-[#3a080c]">Struktur DPSS:</strong> Bersedia membentuk, menyusun, dan mengelola struktur kepengurusan secara aktif dan bertanggung jawab hingga tingkat DPSS (Dewan Pimpinan Sektor Satuan / Desa / Kelurahan).
                      </li>
                      <li>
                        <strong className="text-[#3a080c]">Anggota Binaan & KUB:</strong> Bersedia menghimpun anggota binaan dan membentuk Kelompok Usaha Bersama (KUB) dengan jumlah 10 sampai dengan 20 orang anggota per kelompok di wilayah kepengurusan masing-masing.
                      </li>
                      <li>
                        <strong className="text-[#3a080c]">Akses Pemasaran / Pasar:</strong> Bersedia membuka akses pemasaran, memperluas jejaring kerja sama, dan menjadi jembatan pasar bagi produk-produk dan komoditas usaha yang dihasilkan oleh anggota binaan.
                      </li>
                      <li>
                        <strong className="text-[#3a080c]">Modal Usaha & Pembinaan:</strong> Bersedia menyalurkan bantuan/modal usaha serta melaksanakan program pembinaan, pendampingan usaha, dan pengawasan secara berkelanjutan demi kesejahteraan bersama.
                      </li>
                    </ol>
                  </div>

                  {/* Checkbox Persetujuan */}
                  <div className="mt-4">
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-[#d4af37]">
                      <input
                        type="checkbox"
                        checked={values.pernyataan_disetujui}
                        onChange={(e) => {
                          setValues((prev) => ({ ...prev, pernyataan_disetujui: e.target.checked }))
                          if (errors.pernyataan_disetujui) {
                            setErrors((prev) => {
                              const update = { ...prev }
                              delete update.pernyataan_disetujui
                              return update
                            })
                          }
                        }}
                        className="mt-0.5 h-4.5 w-4.5 rounded accent-[#3a080c]"
                      />
                      <span className="text-xs font-medium leading-snug text-slate-800">
                        Saya telah membaca, memahami, dan menyetujui seluruh ketentuan pernyataan di atas secara sadar tanpa paksaan dari pihak mana pun.
                      </span>
                    </label>
                    {errors.pernyataan_disetujui && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.pernyataan_disetujui}</p>
                    )}
                  </div>
                </section>

                {/* ── BAGIAN 6: TANDA TANGAN DIGITAL ── */}
                <section
                  id="field-tanda_tangan"
                  className="rounded-2xl border border-[#d4af37]/35 bg-white p-5 text-slate-800 shadow-xl sm:p-7"
                  aria-labelledby="section-6-heading"
                >
                  <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3a080c] text-xs font-bold text-[#d4af37]">
                      6
                    </span>
                    <div>
                      <h2 id="section-6-heading" className="text-base font-bold text-[#3a080c]">
                        Tanda Tangan Digital
                      </h2>
                      <p className="text-xs text-slate-500">
                        Bubuhkan tanda tangan asli Anda pada area kanvas di bawah ini
                      </p>
                    </div>
                  </div>

                  <SignatureCanvas
                    ref={signatureRef}
                    onChange={(file) => {
                      setTandaTangan(file)
                      if (errors.tanda_tangan) {
                        setErrors((prev) => {
                          const update = { ...prev }
                          delete update.tanda_tangan
                          return update
                        })
                      }
                    }}
                  />

                  {errors.tanda_tangan && (
                    <p className="mt-2 text-xs font-medium text-red-600">{errors.tanda_tangan}</p>
                  )}
                </section>

                {/* Pemberitahuan jika seluruh daerah dan jabatan sudah terisi penuh */}
                {isAllFormasiFull && (
                  <div
                    role="alert"
                    className="rounded-xl border border-amber-400/50 bg-amber-950/70 p-4 text-xs text-amber-100"
                  >
                    <div className="flex items-start gap-2.5">
                      <Icon name="info" className="mt-0.5 shrink-0 !h-4 !w-4 text-amber-300" />
                      <div>
                        <p className="font-semibold text-amber-50">Seluruh Formasi Sudah Penuh</p>
                        <p className="mt-0.5 leading-5 text-amber-100/90">
                          Seluruh daerah dan jabatan pada tingkat kepengurusan ini sudah terisi penuh. Pengiriman formulir
                          pendaftaran baru sementara dinonaktifkan.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Error Message Alert jika submit gagal */}
                {submitError && (
                  <div className="rounded-xl border border-red-400/50 bg-red-950/80 p-4 text-xs text-red-100">
                    <div className="flex items-start gap-2.5">
                      <Icon name="close" className="mt-0.5 shrink-0 !h-4 !w-4 text-red-300" />
                      <div>
                        <p className="font-semibold text-white">Gagal Mengirim Berkas</p>
                        <p className="mt-0.5 leading-5 text-red-100/90">{submitError}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TOMBOL AKSI: KIRIM BERKAS & KELUAR ── */}
                <div className="flex flex-col-reverse items-center justify-between gap-4 pt-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={onBack}
                    disabled={isSubmitting}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#3a080c] px-6 text-sm font-semibold text-[#f0d77a] transition hover:border-[#d4af37] hover:bg-[#541016] sm:w-auto"
                  >
                    <Icon name="arrow" className="!h-4 !w-4 rotate-180" />
                    KELUAR
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || isAllFormasiFull || isSelectedWilayahFull}
                    className="group relative flex min-h-13 w-full items-center justify-center gap-3 overflow-hidden rounded-xl border border-[#f0d77a]/70 bg-gradient-to-r from-[#d4af37] to-[#f0d77a] px-8 text-base font-extrabold text-[#3a080c] shadow-lg shadow-black/30 transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {isSubmitting ? (
                      <>
                        <svg
                          className="h-5 w-5 animate-spin text-[#3a080c]"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        <span>MENGIRIM BERKAS...</span>
                      </>
                    ) : (
                      <>
                        <Icon name="file" className="!h-5 !w-5" />
                        <span>KIRIM BERKAS</span>
                        <Icon
                          name="arrow"
                          className="!h-4.5 !w-4.5 transition-transform group-hover:translate-x-1"
                        />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </main>
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-[#d4af37]/20 bg-[#240407] px-4 py-5 text-center text-xs text-[#e8dcc6]/70">
        <span>© 2025 Ikatan Persaudaraan Lima Lima Lima. Sistem Pendaftaran Pengurus.</span>
      </footer>
    </div>
  )
}
