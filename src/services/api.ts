import { supabase, supabaseUrl, supabaseAnonKey } from '../supabaseClient'

export interface MasterJabatanItem {
  id: number | string
  nama_jabatan: string
  urutan?: number
  status_aktif?: boolean
}

export interface WilayahItem {
  id: number | string
  nama: string
  parent_id?: number | string | null
  tingkat?: string
  kode_wilayah?: string
}

// 17 Jabatan resmi Ikatan Persaudaraan Lima Lima Lima (sebagai referensi resmi & fallback)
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

/**
 * Mengambil daftar master jabatan dari Supabase
 * Menggunakan pemetaan kolom yang fleksibel (nama_jabatan ?? nama ?? name)
 */
export async function getMasterJabatan(): Promise<{ data: MasterJabatanItem[]; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('master_jabatan')
      .select('*')

    if (error) {
      console.warn('Gagal memuat master_jabatan dari Supabase:', error.message)
      return { data: [], error: error.message }
    }

    if (!data || data.length === 0) {
      return { data: [], error: 'Tabel master_jabatan tidak memiliki baris data.' }
    }

    // Pemetaan kolom fleksibel
    const mapped: MasterJabatanItem[] = data
      .filter((row: any) => row.status_aktif !== false)
      .map((row: any) => {
        const id = row.id ?? row.kode ?? row.kode_jabatan
        const nama = row.nama_jabatan ?? row.nama ?? row.name ?? row.title ?? `Jabatan #${id}`
        const urutan = typeof row.urutan === 'number' ? row.urutan : 999
        return {
          id,
          nama_jabatan: String(nama).trim(),
          urutan,
          status_aktif: row.status_aktif ?? true,
        }
      })

    // Urutkan berdasarkan urutan ASC jika ada, atau alfabet
    mapped.sort((a, b) => {
      if (a.urutan !== b.urutan) {
        return (a.urutan ?? 999) - (b.urutan ?? 999)
      }
      return a.nama_jabatan.localeCompare(b.nama_jabatan)
    })

    return { data: mapped, error: null }
  } catch (err: any) {
    console.error('Exception saat getMasterJabatan:', err)
    return { data: [], error: err.message || 'Terjadi kesalahan jaringan saat memuat master jabatan.' }
  }
}

/**
 * Mengambil data wilayah bertingkat berdasarkan parent_id atau tingkat
 * Menggunakan pemetaan kolom fleksibel: nama_wilayah ?? nama ?? name, parent_id, tingkat
 */
export async function getWilayahByParent(
  parentId: number | string | null,
  tingkatExpected?: string
): Promise<{ data: WilayahItem[]; error: string | null }> {
  try {
    let query = supabase.from('wilayah').select('*')

    if (parentId === null) {
      // Tingkat teratas (Provinsi): parent_id bernilai null atau is null
      query = query.is('parent_id', null)
    } else {
      query = query.eq('parent_id', parentId)
    }

    const { data, error } = await query

    if (error) {
      // Jika filter is parent_id null gagal karena struktur berbeda, coba ambil dengan filter tingkat jika ada
      if (parentId === null && tingkatExpected) {
        const fallbackRes = await supabase
          .from('wilayah')
          .select('*')
          .ilike('tingkat', `%${tingkatExpected}%`)

        if (!fallbackRes.error && fallbackRes.data && fallbackRes.data.length > 0) {
          return { data: mapWilayahRows(fallbackRes.data), error: null }
        }
      }
      console.warn(`Gagal memuat wilayah parent_id=${parentId}:`, error.message)
      return { data: [], error: error.message }
    }

    if (!data || data.length === 0) {
      // Coba toleransi jika parentId null dan tidak ada row dengan parent_id null, cari dengan tingkat
      if (parentId === null) {
        const altRes = await supabase
          .from('wilayah')
          .select('*')
          .or('tingkat.ilike.%PROV%,tingkat.ilike.%DPD%')
          .limit(100)

        if (!altRes.error && altRes.data && altRes.data.length > 0) {
          return { data: mapWilayahRows(altRes.data), error: null }
        }
      }
      return { data: [], error: null }
    }

    return { data: mapWilayahRows(data), error: null }
  } catch (err: any) {
    console.error(`Exception saat getWilayahByParent(${parentId}):`, err)
    return { data: [], error: err.message || 'Gagal memuat data wilayah.' }
  }
}

function mapWilayahRows(data: any[]): WilayahItem[] {
  const mapped = data.map((row: any) => {
    const id = row.id ?? row.kode ?? row.kode_wilayah
    const nama = row.nama_wilayah ?? row.nama ?? row.name ?? row.wilayah ?? `Wilayah #${id}`
    const parent_id = row.parent_id ?? row.parent ?? null
    const tingkat = row.tingkat ?? row.level ?? row.tipe ?? row.jenis ?? ''
    const kode_wilayah = row.kode_wilayah ?? row.kode ?? ''

    return {
      id,
      nama: String(nama).trim(),
      parent_id,
      tingkat: String(tingkat).trim(),
      kode_wilayah: String(kode_wilayah).trim(),
    }
  })

  // Urutkan alfabet
  mapped.sort((a, b) => a.nama.localeCompare(b.nama))
  return mapped
}

export interface SubmitResponse {
  success: boolean
  message: string
  data?: any
}

/**
 * Mengirim formulir pendaftaran ke Edge Function `daftar-calon-pengurus`
 * menggunakan multipart/form-data.
 */
export async function submitPendaftaran(formData: FormData): Promise<SubmitResponse> {
  try {
    // Coba via supabase.functions.invoke terlebih dahulu
    const invokeRes = await supabase.functions.invoke('daftar-calon-pengurus', {
      body: formData,
    })

    if (invokeRes.error) {
      console.warn('supabase.functions.invoke error:', invokeRes.error)
      // Jika terjadi error dari invoke, periksa apakah ada respons text / data dari server
      const msg = invokeRes.error.message || 'Gagal menghubungi Edge Function daftar-calon-pengurus.'
      
      // Fallback ke direct fetch jika invoke gagal karena formatting multipart
      return await directFetchSubmit(formData, msg)
    }

    const resData = invokeRes.data
    if (resData && typeof resData === 'object') {
      return {
        success: resData.success !== false,
        message: resData.message || (resData.success ? 'Pendaftaran berhasil dikirim!' : 'Terjadi kesalahan pada server.'),
        data: resData.data,
      }
    }

    return {
      success: true,
      message: 'Pendaftaran berhasil dikirim!',
      data: resData,
    }
  } catch (err: any) {
    console.error('Exception saat submitPendaftaran:', err)
    return await directFetchSubmit(formData, err.message)
  }
}

async function directFetchSubmit(formData: FormData, originalErrorMsg?: string): Promise<SubmitResponse> {
  try {
    const url = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/daftar-calon-pengurus`
    const headers: Record<string, string> = {}

    if (supabaseAnonKey) {
      headers['apikey'] = supabaseAnonKey
      headers['Authorization'] = `Bearer ${supabaseAnonKey}`
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    })

    const text = await response.text()
    let parsed: any = null
    try {
      parsed = JSON.parse(text)
    } catch {
      // non-JSON response
    }

    if (!response.ok) {
      const errorMsg = parsed?.message || parsed?.error || `Gagal mengirim berkas (Status ${response.status}): ${text.slice(0, 150)}`
      return {
        success: false,
        message: errorMsg,
      }
    }

    return {
      success: parsed?.success !== false,
      message: parsed?.message || 'Pendaftaran berhasil dikirim!',
      data: parsed?.data,
    }
  } catch (directErr: any) {
    return {
      success: false,
      message: directErr.message || originalErrorMsg || 'Gagal mengirim formulir ke server.',
    }
  }
}
