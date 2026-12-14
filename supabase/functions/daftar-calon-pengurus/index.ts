import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0'
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'https://esm.sh/pdf-lib@1.17.1'

interface MasterJabatanItem {
  id: number | string
  nama_jabatan: string
  urutan?: number
  status_aktif?: boolean
}

type TingkatPengurus = 'DPD' | 'DPC' | 'DPS' | 'DPSS'

const DPSS_JABATAN: {
  nama_jabatan: string
  alias_master: string[]
}[] = [
  { nama_jabatan: 'KETUA', alias_master: ['KETUA'] },
  { nama_jabatan: 'SEKRETARIS', alias_master: ['SEKRETARIS'] },
  { nama_jabatan: 'BENDAHARA', alias_master: ['BENDAHARA'] },
  {
    nama_jabatan: 'KOORDINATOR KEL. USAHA',
    alias_master: [
      'KOORDINATOR KEL. USAHA',
      'KOORDINATOR KEL USAHA',
      'KOORDINATOR KELOMPOK USAHA',
      'KA. SEKSI USAHA',
    ],
  },
  {
    nama_jabatan: 'OPERATOR KOMPUTER',
    alias_master: ['OPERATOR KOMPUTER', 'KA. SEKSI IT', 'KEPALA SEKSI IT'],
  },
  {
    nama_jabatan: 'SATGAS',
    alias_master: ['SATGAS', 'KA. SEKSI SATGAS', 'KEPALA SEKSI SATGAS'],
  },
  { nama_jabatan: 'OB', alias_master: ['OB'] },
]

function normalizeKey(value: unknown): string {
  return String(value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function normalizeTingkatPengurus(value: unknown): TingkatPengurus | null {
  const level = normalizeKey(value)
  if (level === 'DPD' || level.includes('PROV')) return 'DPD'
  if (level === 'DPC' || level.includes('KAB') || level.includes('KOTA')) return 'DPC'
  if (level === 'DPSS' || level === 'DPSM' || level.includes('DESA') || level.includes('KEL')) {
    return 'DPSS'
  }
  if (level === 'DPS' || level.includes('KEC')) return 'DPS'
  return null
}

function getJabatanByTingkat(
  masterJabatan: MasterJabatanItem[],
  level: unknown,
): MasterJabatanItem[] {
  if (normalizeTingkatPengurus(level) !== 'DPSS') return masterJabatan

  const usedIds = new Set<string>()
  const mapped: (MasterJabatanItem | null)[] = DPSS_JABATAN.map(
    (definition, index) => {
      const role = definition.alias_master
        .map((alias) =>
          masterJabatan.find(
            (item) => normalizeKey(item.nama_jabatan) === normalizeKey(alias),
          ),
        )
        .find((item) => item && !usedIds.has(String(item.id)))
      if (!role) return null

      usedIds.add(String(role.id))
      return {
        ...role,
        nama_jabatan: definition.nama_jabatan,
        urutan: index + 1,
      }
    },
  )

  const available = mapped.filter(
    (item): item is MasterJabatanItem => item !== null,
  )
  return available.length === DPSS_JABATAN.length ? available : []
}

function getJabatanDisplayName(name: unknown, level: unknown): string {
  const rawName = String(name || '').trim()
  if (normalizeTingkatPengurus(level) !== 'DPSS') return rawName

  const normalizedName = normalizeKey(rawName)
  return (
    DPSS_JABATAN.find((definition) =>
      definition.alias_master.some(
        (alias) => normalizeKey(alias) === normalizedName,
      ),
    )?.nama_jabatan || rawName
  )
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const JUDUL_FORM = 'FORMULIR PERMOHONAN PENGURUS IKATAN PERSAUDARAAN LIMA LIMA LIMA'
const PERNYATAAN_PEMBUKA =
  'Dengan ini saya mengajukan diri sebagai Pengurus Ikatan Persaudaraan Lima Lima Lima. Apabila pengajuan ini disetujui, saya bersedia:'
const PERNYATAAN = [
  'Menyusun struktur pengurus DPSS, membentuk anggota binaan, serta membentuk Kelompok Usaha Bersama dengan jumlah 10-20 anggota per kelompok.',
  'Bekerja sama untuk membantu memasarkan atau menciptakan pasar bagi anggota binaan.',
  'Bersinergi dengan organisasi dalam upaya menciptakan modal usaha bagi anggota binaan.',
  'Ikut bertanggung jawab dalam pembinaan, pendampingan, pengawasan, pengontrolan, serta pengambilan tindakan terhadap modal usaha yang dikeluarkan atas nama organisasi untuk anggota binaan.',
]
const PENUTUP =
  'Demikian permohonan menjadi pengurus organisasi ini saya ajukan. Besar harapan saya untuk dapat menjadi bagian dari Ikatan Persaudaraan Lima Lima Lima.'

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

const NAMA_REFERENSI = 'Khaidir Idrus, SIP, M.Si'

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  })
}

function cleanText(val: unknown): string {
  return String(val ?? '')
    .replace(/\r\n/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function formatTanggalIndonesiaWIB(date: Date): string {
  // Konversi ke WIB (UTC+7) secara deterministik
  const wibMs = date.getTime() + 7 * 60 * 60 * 1000
  const wib = new Date(wibMs)
  const day = wib.getUTCDate()
  const monthName = BULAN_ID[wib.getUTCMonth()] ?? 'Januari'
  const year = wib.getUTCFullYear()
  return `${day} ${monthName} ${year}`
}

const HURUF_TETAP = new Set(['DKI', 'DI', 'NTB', 'NTT', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII'])

function rapikanNamaWilayah(nama: string): string {
  const cleaned = cleanText(nama)
  if (!cleaned) return ''
  if (cleaned !== cleaned.toUpperCase()) return cleaned
  return cleaned.replace(/[A-Za-z]+/g, (word) => {
    if (HURUF_TETAP.has(word)) return word
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  })
}

interface WilayahRow {
  id: number
  nama_wilayah: string
  tingkat: string
  parent_id: number | null
  kode_wilayah: string | null
}

function formatSingleWilayah(w: WilayahRow): string {
  const nama = cleanText(w.nama_wilayah)
  const tingkat = cleanText(w.tingkat).toUpperCase()
  const kode = cleanText(w.kode_wilayah)

  if (tingkat.includes('DESA') || tingkat.includes('KEL')) {
    const seg = kode.split('.').pop() ?? ''
    const isKel = seg.startsWith('1') || /^\s*(kelurahan|kel\.?)\s/i.test(nama)
    const stripped = nama.replace(/^\s*(kelurahan|kel\.?|desa)\s+/i, '')
    return `${isKel ? 'Kelurahan' : 'Desa'} ${rapikanNamaWilayah(stripped)}`
  }
  if (tingkat.includes('KEC')) {
    const stripped = nama.replace(/^\s*(kecamatan|kec\.?)\s+/i, '')
    return `Kecamatan ${rapikanNamaWilayah(stripped)}`
  }
  if (tingkat.includes('KAB') || tingkat.includes('KOTA')) {
    const seg = kode.split('.').pop() ?? ''
    const segNum = Number.parseInt(seg, 10)
    const isKota = (!Number.isNaN(segNum) && segNum >= 71) || /^\s*kota\s/i.test(nama)
    const stripped = nama.replace(/^\s*(kota|kabupaten|kab\.?)\s+/i, '')
    return `${isKota ? 'Kota' : 'Kabupaten'} ${rapikanNamaWilayah(stripped)}`
  }
  if (tingkat.includes('PROV')) {
    const stripped = nama.replace(/^\s*(provinsi|prov\.?)\s+/i, '')
    return `Provinsi ${rapikanNamaWilayah(stripped)}`
  }
  return rapikanNamaWilayah(nama)
}

function isPng(bytes: Uint8Array): boolean {
  return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
}

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
}

function getImageMeta(bytes: Uint8Array): { ext: string; contentType: string } | null {
  if (isPng(bytes)) return { ext: 'png', contentType: 'image/png' }
  if (isJpeg(bytes)) return { ext: 'jpg', contentType: 'image/jpeg' }
  return null
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['']
  const lines: string[] = []
  let current = words[0]

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate
    } else {
      lines.push(current)
      current = words[i]
    }
  }
  lines.push(current)
  return lines
}

function drawCenteredText(page: PDFPage, text: string, centerX: number, y: number, font: PDFFont, fontSize: number) {
  const w = font.widthOfTextAtSize(text, fontSize)
  page.drawText(text, {
    x: centerX - w / 2,
    y,
    size: fontSize,
    font,
    color: rgb(0, 0, 0),
  })
}

async function generateSuratPdf(params: {
  namaLengkap: string
  alamat: string
  nik: string
  usaha: string
  noHp: string
  tingkatPengurus: string
  wilayahTeks: string
  jabatanTeks: string
  tempatTanggal: string
  ttdBytes: Uint8Array
  fotoDiriBytes: Uint8Array
  fotoKtpBytes: Uint8Array
}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  pdfDoc.setTitle('Surat Permohonan Calon Pengurus 555')

  const fontRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman)
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold)

  // A4: 595.28 x 841.89 pt
  const pageWidth = 595.28
  const pageHeight = 841.89
  const marginX = 56 // ~2 cm
  const contentWidth = pageWidth - marginX * 2

  const page1 = pdfDoc.addPage([pageWidth, pageHeight])
  let y = pageHeight - 54

  // Judul Form (centered, wrapped if needed)
  const titleSize = 12.5
  const titleLines = wrapText(JUDUL_FORM, fontBold, titleSize, contentWidth)
  for (const line of titleLines) {
    drawCenteredText(page1, line, pageWidth / 2, y, fontBold, titleSize)
    y -= 17
  }
  y -= 8

  // Pembuka tabel
  const bodySize = 11
  const lineHeight = 15
  page1.drawText('Yang bertanda tangan di bawah ini:', {
    x: marginX,
    y,
    size: bodySize,
    font: fontRegular,
    color: rgb(0, 0, 0),
  })
  y -= 20

  // Tabel data diri
  const labelWidth = 130
  const colonWidth = 14
  const valueX = marginX + labelWidth + colonWidth
  const valueMaxWidth = contentWidth - labelWidth - colonWidth

  const rows: [string, string][] = [
    ['Nama lengkap', params.namaLengkap],
    ['Alamat', params.alamat],
    ['No. NIK', params.nik],
    ['Usaha', params.usaha],
    ['No. HP', params.noHp],
    ['Tingkat kepengurusan', params.tingkatPengurus],
    ['Wilayah', params.wilayahTeks || '-'],
    ['Jabatan yang diajukan', params.jabatanTeks || '-'],
  ]

  for (const [label, val] of rows) {
    const valLines = wrapText(val || '-', fontRegular, bodySize, valueMaxWidth)
    page1.drawText(label, { x: marginX, y, size: bodySize, font: fontRegular, color: rgb(0, 0, 0) })
    page1.drawText(':', { x: marginX + labelWidth, y, size: bodySize, font: fontRegular, color: rgb(0, 0, 0) })
    for (const vLine of valLines) {
      page1.drawText(vLine, { x: valueX, y, size: bodySize, font: fontRegular, color: rgb(0, 0, 0) })
      y -= lineHeight
    }
    y -= 2
  }

  y -= 10

  // Pernyataan pembuka
  for (const line of wrapText(PERNYATAAN_PEMBUKA, fontRegular, bodySize, contentWidth)) {
    page1.drawText(line, { x: marginX, y, size: bodySize, font: fontRegular, color: rgb(0, 0, 0) })
    y -= lineHeight
  }
  y -= 6

  // Daftar pernyataan 1-4
  const indentX = marginX + 18
  const itemWidth = contentWidth - 18
  for (let i = 0; i < PERNYATAAN.length; i++) {
    const itemLines = wrapText(PERNYATAAN[i], fontRegular, bodySize, itemWidth)
    page1.drawText(`${i + 1}.`, { x: marginX, y, size: bodySize, font: fontRegular, color: rgb(0, 0, 0) })
    for (const itemLine of itemLines) {
      page1.drawText(itemLine, { x: indentX, y, size: bodySize, font: fontRegular, color: rgb(0, 0, 0) })
      y -= lineHeight
    }
    y -= 3
  }

  y -= 6

  // Penutup
  for (const line of wrapText(PENUTUP, fontRegular, bodySize, contentWidth)) {
    page1.drawText(line, { x: marginX, y, size: bodySize, font: fontRegular, color: rgb(0, 0, 0) })
    y -= lineHeight
  }

  // Blok tanda tangan dua kolom di bagian bawah halaman 1
  // Pastikan jarak aman dari teks penutup dan tidak terpotong batas bawah halaman
  const blockHeight = 135
  const minBottomMargin = 48
  const blockTopY = Math.max(y - 22, minBottomMargin + blockHeight)

  const colWidth = contentWidth / 2
  const leftCenterX = marginX + colWidth / 2
  const rightCenterX = marginX + colWidth + colWidth / 2

  // Kolom kanan: Tanggal pengajuan, Calon Pengurus, Ikatan Persaudaraan 555, TTD, (Nama Lengkap)
  let rightY = blockTopY
  const dateLines = wrapText(params.tempatTanggal, fontRegular, bodySize, colWidth - 12)
  for (const dLine of dateLines) {
    drawCenteredText(page1, dLine, rightCenterX, rightY, fontRegular, bodySize)
    rightY -= 14
  }

  drawCenteredText(page1, 'Calon Pengurus', rightCenterX, rightY, fontRegular, bodySize)
  rightY -= 14
  drawCenteredText(page1, 'Ikatan Persaudaraan 555', rightCenterX, rightY, fontRegular, bodySize)
  rightY -= 8

  // Gambar tanda tangan pemohon di tengah kolom kanan
  const sigImage = await pdfDoc.embedPng(params.ttdBytes)
  const maxSigW = 140
  const maxSigH = 60
  const sigScale = Math.min(maxSigW / sigImage.width, maxSigH / sigImage.height, 1)
  const sigW = sigImage.width * sigScale
  const sigH = sigImage.height * sigScale
  const sigBottomY = rightY - sigH

  page1.drawImage(sigImage, {
    x: rightCenterX - sigW / 2,
    y: sigBottomY,
    width: sigW,
    height: sigH,
  })

  const bottomNameY = sigBottomY - 16

  // Nama lengkap pemohon di bawah tanda tangan
  const pemohonLines = wrapText(`( ${params.namaLengkap} )`, fontRegular, bodySize, colWidth - 10)
  let pemohonY = bottomNameY
  for (const pLine of pemohonLines) {
    drawCenteredText(page1, pLine, rightCenterX, pemohonY, fontRegular, bodySize)
    pemohonY -= 14
  }

  // Kolom kiri: Referensi di atas, ( Khaidir Idrus, SIP, M.Si ) sejajar di bawah
  drawCenteredText(page1, 'Referensi', leftCenterX, blockTopY, fontRegular, bodySize)
  drawCenteredText(page1, `( ${NAMA_REFERENSI} )`, leftCenterX, bottomNameY, fontRegular, bodySize)

  // ---- Halaman 2: Lampiran Foto Diri & Foto KTP ----
  const page2 = pdfDoc.addPage([pageWidth, pageHeight])
  let y2 = pageHeight - 54

  drawCenteredText(page2, 'LAMPIRAN', pageWidth / 2, y2, fontBold, 13)
  y2 -= 18
  drawCenteredText(page2, `Pemohon: ${params.namaLengkap}`, pageWidth / 2, y2, fontRegular, bodySize)
  y2 -= 28

  const embedFoto = async (bytes: Uint8Array) => {
    if (isPng(bytes)) return await pdfDoc.embedPng(bytes)
    if (isJpeg(bytes)) return await pdfDoc.embedJpg(bytes)
    throw new Error('Format foto harus JPG atau PNG.')
  }

  const fotoDiriImg = await embedFoto(params.fotoDiriBytes)
  const fotoKtpImg = await embedFoto(params.fotoKtpBytes)

  page2.drawText('Foto Diri', { x: marginX, y: y2, size: bodySize, font: fontBold, color: rgb(0, 0, 0) })
  y2 -= 12

  const fdMaxW = 170
  const fdMaxH = 220
  const fdScale = Math.min(fdMaxW / fotoDiriImg.width, fdMaxH / fotoDiriImg.height)
  const fdW = fotoDiriImg.width * fdScale
  const fdH = fotoDiriImg.height * fdScale
  page2.drawImage(fotoDiriImg, {
    x: (pageWidth - fdW) / 2,
    y: y2 - fdH,
    width: fdW,
    height: fdH,
  })
  y2 -= fdH + 28

  page2.drawText('Foto KTP', { x: marginX, y: y2, size: bodySize, font: fontBold, color: rgb(0, 0, 0) })
  y2 -= 12

  const fkMaxW = 390
  const fkMaxH = 250
  const fkScale = Math.min(fkMaxW / fotoKtpImg.width, fkMaxH / fotoKtpImg.height)
  const fkW = fotoKtpImg.width * fkScale
  const fkH = fotoKtpImg.height * fkScale
  page2.drawImage(fotoKtpImg, {
    x: (pageWidth - fkW) / 2,
    y: y2 - fkH,
    width: fkW,
    height: fkH,
  })

  return await pdfDoc.save()
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ success: false, message: 'Method tidak diizinkan.' }, 405)
  }

  const contentType = req.headers.get('content-type') ?? ''
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return jsonResponse({ success: false, message: 'Formulir harus dikirim menggunakan multipart/form-data.' }, 415)
  }

  try {
    const formData = await req.formData()

    const namaLengkap = cleanText(formData.get('nama_lengkap'))
    const alamatRaw = String(formData.get('alamat') ?? '').trim()
    const alamat = cleanText(alamatRaw)
    const nik = cleanText(formData.get('nik'))
    const noHp = cleanText(formData.get('no_hp'))
    const usaha = cleanText(formData.get('usaha'))
    const tingkatPengurusInput = cleanText(formData.get('tingkat_pengurus'))
    const tingkatPengurus = normalizeTingkatPengurus(tingkatPengurusInput)
    const wilayahId = Number(formData.get('wilayah_id'))
    const jabatanId = Number(formData.get('jabatan_id'))
    const pernyataanDisetujui = String(formData.get('pernyataan_disetujui') ?? '').toLowerCase() === 'true'

    const fotoDiriFile = formData.get('foto_diri')
    const fotoKtpFile = formData.get('foto_ktp')
    const tandaTanganFile = formData.get('tanda_tangan')

    if (!tingkatPengurus) {
      return jsonResponse({
        success: false,
        message: 'Tingkat kepengurusan harus DPD, DPC, DPS, atau DPSS.',
      }, 400)
    }

    if (
      !namaLengkap ||
      !alamat ||
      !nik ||
      !noHp ||
      !usaha ||
      !Number.isFinite(wilayahId) ||
      !Number.isInteger(jabatanId) ||
      jabatanId <= 0 ||
      !pernyataanDisetujui ||
      !(fotoDiriFile instanceof File) ||
      !(fotoKtpFile instanceof File) ||
      !(tandaTanganFile instanceof File)
    ) {
      return jsonResponse({ success: false, message: 'Data formulir belum lengkap atau tidak valid.' }, 400)
    }

    const fotoDiriBytes = new Uint8Array(await fotoDiriFile.arrayBuffer())
    const fotoKtpBytes = new Uint8Array(await fotoKtpFile.arrayBuffer())
    const ttdBytes = new Uint8Array(await tandaTanganFile.arrayBuffer())

    if (!isPng(ttdBytes)) {
      return jsonResponse({ success: false, message: 'Format tanda tangan harus PNG yang valid.' }, 400)
    }
    const fotoDiriMeta = getImageMeta(fotoDiriBytes)
    const fotoKtpMeta = getImageMeta(fotoKtpBytes)
    if (!fotoDiriMeta || !fotoKtpMeta) {
      return jsonResponse({ success: false, message: 'Format foto diri dan foto KTP harus JPG atau PNG.' }, 400)
    }
    if (fotoDiriBytes.length > MAX_PHOTO_BYTES || fotoKtpBytes.length > MAX_PHOTO_BYTES) {
      return jsonResponse({ success: false, message: 'Ukuran foto diri dan foto KTP maksimal 5 MB.' }, 400)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ success: false, message: 'Konfigurasi server Supabase belum lengkap.' }, 500)
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey)

    // Keep database IDs unchanged; DPSS labels are mapped from the legacy master rows.
    const { data: masterJabatanRows, error: masterJabatanError } = await supabase
      .from('master_jabatan')
      .select('*')
    if (masterJabatanError) {
      return jsonResponse({
        success: false,
        message: `Gagal memvalidasi master jabatan: ${masterJabatanError.message}`,
      }, 500)
    }

    const masterJabatan: MasterJabatanItem[] = (masterJabatanRows ?? [])
      .filter((row: any) => row.status_aktif !== false)
      .map((row: any, index: number) => ({
        id: row.id,
        nama_jabatan: String(
          row.nama_jabatan ?? row.nama ?? row.name ?? `Jabatan #${row.id}`,
        ).trim(),
        urutan: typeof row.urutan === 'number' ? row.urutan : index + 1,
        status_aktif: row.status_aktif ?? true,
      }))
    const jabatanRow = masterJabatan.find(
      (row) => String(row.id) === String(jabatanId),
    )
    if (!jabatanRow) {
      return jsonResponse({
        success: false,
        message: 'Jabatan yang dipilih tidak tersedia atau sudah tidak aktif.',
      }, 400)
    }

    if (tingkatPengurus === 'DPSS') {
      const jabatanDpss = getJabatanByTingkat(masterJabatan, tingkatPengurus)
      if (jabatanDpss.length !== 7) {
        return jsonResponse({
          success: false,
          message: 'Konfigurasi tujuh jabatan DPSS belum lengkap pada master jabatan.',
        }, 500)
      }
      if (!jabatanDpss.some((jabatan) => String(jabatan.id) === String(jabatanId))) {
        return jsonResponse({
          success: false,
          message: 'Jabatan yang dipilih tidak termasuk dalam tujuh jabatan DPSS.',
        }, 400)
      }
    }

    const jabatanTeks =
      getJabatanDisplayName(jabatanRow.nama_jabatan, tingkatPengurus) ||
      `Jabatan #${jabatanId}`

    // Telusuri hierarki wilayah ke atas melalui parent_id
    const wilayahChain: WilayahRow[] = []
    let currentWilayahId: number | null = wilayahId
    for (let hop = 0; hop < 5 && currentWilayahId !== null; hop++) {
      const { data: wRow, error: wilayahError } = await supabase
        .from('wilayah')
        .select('id, nama_wilayah, tingkat, parent_id, kode_wilayah')
        .eq('id', currentWilayahId)
        .maybeSingle()

      if (wilayahError) {
        return jsonResponse({
          success: false,
          message: `Gagal memvalidasi wilayah pendaftaran: ${wilayahError.message}`,
        }, 500)
      }
      if (!wRow) break
      wilayahChain.push(wRow as WilayahRow)
      currentWilayahId = wRow.parent_id ?? null
    }
    if (wilayahChain.length === 0) {
      return jsonResponse({
        success: false,
        message: 'Wilayah pendaftaran tidak ditemukan.',
      }, 400)
    }
    if (normalizeTingkatPengurus(wilayahChain[0].tingkat) !== tingkatPengurus) {
      return jsonResponse({
        success: false,
        message: 'Tingkat kepengurusan tidak sesuai dengan tingkat wilayah yang dipilih.',
      }, 400)
    }

    const wilayahTeks = wilayahChain.map(formatSingleWilayah).filter(Boolean).join(', ')
    const kabRow = wilayahChain.find((w) => {
      const t = cleanText(w.tingkat).toUpperCase()
      return t.includes('KAB') || t.includes('KOTA')
    })
    const tempatRaw = kabRow ? formatSingleWilayah(kabRow) : wilayahChain[0] ? formatSingleWilayah(wilayahChain[0]) : ''

    const now = new Date()
    const nowIso = now.toISOString()
    const tglTeks = formatTanggalIndonesiaWIB(now)
    const tempatTanggal = tempatRaw ? `${tempatRaw}, ${tglTeks}` : tglTeks

    const pdfBytes = await generateSuratPdf({
      namaLengkap,
      alamat,
      nik,
      usaha,
      noHp,
      tingkatPengurus,
      wilayahTeks,
      jabatanTeks,
      tempatTanggal,
      ttdBytes,
      fotoDiriBytes,
      fotoKtpBytes,
    })

    const storageBucket = 'dokumen-calon-pengurus'
    const pdfPath = `pendaftaran/${crypto.randomUUID()}.pdf`
    const fotoDiriPath = `foto-diri/${crypto.randomUUID()}.${fotoDiriMeta.ext}`
    const fotoKtpPath = `foto-ktp/${crypto.randomUUID()}.${fotoKtpMeta.ext}`

    const uploadTargets: { label: string; path: string; bytes: Uint8Array; contentType: string }[] = [
      { label: 'foto diri', path: fotoDiriPath, bytes: fotoDiriBytes, contentType: fotoDiriMeta.contentType },
      { label: 'foto KTP', path: fotoKtpPath, bytes: fotoKtpBytes, contentType: fotoKtpMeta.contentType },
      { label: 'berkas PDF', path: pdfPath, bytes: pdfBytes, contentType: 'application/pdf' },
    ]

    const uploadedPaths: string[] = []
    for (const item of uploadTargets) {
      const { error: uploadError } = await supabase.storage
        .from(storageBucket)
        .upload(item.path, item.bytes, {
          contentType: item.contentType,
          upsert: false,
        })

      if (uploadError) {
        if (uploadedPaths.length > 0) {
          await supabase.storage.from(storageBucket).remove(uploadedPaths)
        }
        return jsonResponse({ success: false, message: `Gagal mengunggah ${item.label}: ${uploadError.message}` }, 500)
      }
      uploadedPaths.push(item.path)
    }

    const { data: existingSlot, error: slotCheckError } = await supabase
      .from('struktur_pengurus')
      .select('id, status')
      .eq('wilayah_id', wilayahId)
      .eq('jabatan_id', jabatanId)
      .limit(1)

    if (!slotCheckError && existingSlot && existingSlot.length > 0) {
      await supabase.storage.from(storageBucket).remove(uploadedPaths)
      return jsonResponse(
        {
          success: false,
          code: 'SLOT_TERISI',
          message:
            'Maaf, posisi jabatan pada wilayah tersebut baru saja terisi oleh pendaftar lain. Silakan pilih jabatan atau wilayah lain yang masih tersedia.',
        },
        409
      )
    }

    const { data: insertedRow, error: insertError } = await supabase
      .from('struktur_pengurus')
      .insert({
        wilayah_id: wilayahId,
        jabatan_id: jabatanId,
        nama_lengkap: namaLengkap,
        alamat: alamatRaw,
        nik,
        no_hp: noHp,
        usaha,
        tingkat_pengurus: tingkatPengurus,
        pernyataan_disetujui: true,
        foto_diri_path: fotoDiriPath,
        foto_ktp_path: fotoKtpPath,
        surat_permohonan: pdfPath,
        status: 'MENUNGGU_VERIFIKASI',
        waktu_pendaftaran: nowIso,
      })
      .select()
      .single()

    if (insertError) {
      await supabase.storage.from(storageBucket).remove(uploadedPaths)
      if (insertError.code === '23505') {
        return jsonResponse(
          {
            success: false,
            code: 'SLOT_TERISI',
            message:
              'Maaf, posisi jabatan pada wilayah tersebut baru saja terisi oleh pendaftar lain. Silakan pilih jabatan atau wilayah lain yang masih tersedia.',
          },
          409
        )
      }
      return jsonResponse({ success: false, message: `Gagal menyimpan pendaftaran: ${insertError.message}` }, 500)
    }

    return jsonResponse({
      success: true,
      message: 'Pendaftaran calon pengurus berhasil dikirim dan surat permohonan telah dibuat.',
      data: insertedRow,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses pendaftaran.'
    return jsonResponse({ success: false, message: msg }, 500)
  }
})
