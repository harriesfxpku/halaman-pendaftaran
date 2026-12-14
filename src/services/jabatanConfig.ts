export interface MasterJabatanItem {
  id: number | string
  nama_jabatan: string
  urutan?: number
  status_aktif?: boolean
}

export type TingkatPengurus = 'DPD' | 'DPC' | 'DPS' | 'DPSS'

export const DAFTAR_JABATAN_RESMI = [
  'DEWAN PENGAWAS',
  'KETUA',
  'SEKRETARIS',
  'BENDAHARA',
  'KA. SEKSI KESEKRETARIATAN',
  'KA. SEKSI HUKUM & HAM',
  'KA. SEKSI KEUANGAN',
  'KA. SEKSI OKK',
  'KA. SEKSI SATGAS',
  'KA. SEKSI USAHA',
  'KA. SEKSI IT',
  'KA. SEKSI KEMITRAAN',
  'KA. SEKSI SOSIAL',
  'KA. SEKSI SENI & BUDAYA',
  'KA. SEKSI KOMINFO',
  'KA. SEKSI TENAGA KERJA',
  'OB',
]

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

export function normalizeTingkatPengurus(value: unknown): TingkatPengurus | null {
  const level = normalizeKey(value)
  if (level === 'DPD' || level.includes('PROV')) return 'DPD'
  if (level === 'DPC' || level.includes('KAB') || level.includes('KOTA')) return 'DPC'
  if (level === 'DPSS' || level === 'DPSM' || level.includes('DESA') || level.includes('KEL')) {
    return 'DPSS'
  }
  if (level === 'DPS' || level.includes('KEC')) return 'DPS'
  return null
}

export function getJabatanByTingkat(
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

export function getJabatanDisplayName(
  name: unknown,
  level: unknown,
): string {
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
