/**
 * scripts/sync-wilayah.mjs
 * 
 * Skrip sinkronisasi data wilayah administratif Indonesia dari API publik wilayah.id
 * ke tabel public.wilayah di Supabase.
 * 
 * Kolom tabel public.wilayah:
 * - id (bigint, GENERATED ALWAYS AS IDENTITY, NOT NULL)
 * - nama_wilayah (varchar, NOT NULL) -> UPPERCASE
 * - tingkat (varchar, NOT NULL) -> 'DPD' | 'DPC' | 'DPS' | 'DPSS'
 * - parent_id (bigint, nullable) -> id baris induk di tabel wilayah
 * - kode_wilayah (varchar, nullable) -> misal '11', '11.01', '11.01.01', '11.01.01.2001'
 * - created_at (timestamptz, nullable)
 */

import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const projectRoot = path.resolve(__dirname, '..')

// â”€â”€ 1. Helper Pembaca File .env Sederhana (Tanpa Eksternal Dependency) â”€â”€
function loadEnv() {
  const candidates = [
    path.join(projectRoot, '.env'),
    path.join(projectRoot, '.env.local')
  ]

  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      try {
        const content = fs.readFileSync(envPath, 'utf-8')
        for (const line of content.split('\n')) {
          const trimmed = line.trim()
          if (!trimmed || trimmed.startsWith('#')) continue
          const eqIdx = trimmed.indexOf('=')
          if (eqIdx !== -1) {
            const key = trimmed.slice(0, eqIdx).trim()
            let val = trimmed.slice(eqIdx + 1).trim()
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
              val = val.slice(1, -1)
            }
            if (!process.env[key]) {
              process.env[key] = val
            }
          }
        }
      } catch (err) {
        console.warn(`[WARN] Gagal membaca file ${envPath}:`, err.message)
      }
    }
  }
}

loadEnv()

// â”€â”€ 2. Inisialisasi Supabase Client â”€â”€
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY

if (!supabaseUrl) {
  console.error('[ERROR] SUPABASE_URL atau VITE_SUPABASE_URL belum disetel.')
  process.exit(1)
}

if (!supabaseServiceRoleKey) {
  console.error('[ERROR] SUPABASE_SERVICE_ROLE_KEY belum disetel.')
  console.error('Silakan sediakan environment variable SUPABASE_SERVICE_ROLE_KEY dengan service_role key dari dashboard Supabase.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false }
})

// â”€â”€ 3. Helper Fetch API wilayah.id dengan Retry & Backoff â”€â”€
const BASE_URL = 'https://wilayah.id/api'
const MAX_CONCURRENCY = 5
const BATCH_INSERT_SIZE = 200

async function fetchWithRetry(url, maxRetries = 3, baseDelay = 1000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'WilayahSync/1.0 (SIMPATI pendaftaran-pengurus-555)' }
      })

      if (res.status === 429) {
        const wait = baseDelay * attempt * 2
        console.warn(`   [429 Rate Limit] Menunggu ${wait}ms sebelum mencoba ulang: ${url}`)
        await new Promise((resolve) => setTimeout(resolve, wait))
        continue
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`)
      }

      const json = await res.json()
      return json.data || []
    } catch (err) {
      if (attempt === maxRetries) {
        throw new Error(`Gagal fetch ${url} setelah ${maxRetries} percobaan: ${err.message}`)
      }
      await new Promise((resolve) => setTimeout(resolve, baseDelay * attempt))
    }
  }
  return []
}

// â”€â”€ 4. Concurrency Limiter Pool â”€â”€
async function mapConcurrent(items, concurrency, fn) {
  const results = new Array(items.length)
  let index = 0
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (index < items.length) {
      const current = index++
      results[current] = await fn(items[current], current)
    }
  })
  await Promise.all(workers)
  return results
}

// â”€â”€ 5. Helper Query Data Eksisting dari Supabase (Menghindari Batas Limit 1000) â”€â”€
async function getExistingByParentIds(parentIds, tingkat) {
  const map = new Map() // kode_wilayah -> id
  if (parentIds.length === 0) return map

  const chunkSize = 50
  for (let i = 0; i < parentIds.length; i += chunkSize) {
    const chunk = parentIds.slice(i, i + chunkSize)
    let from = 0
    const pageSize = 1000
    while (true) {
      let query = supabase
        .from('wilayah')
        .select('id, kode_wilayah')
        .in('parent_id', chunk)
        .range(from, from + pageSize - 1)

      if (tingkat) {
        query = query.eq('tingkat', tingkat)
      }

      const { data, error } = await query
      if (error) throw error
      if (!data || data.length === 0) break

      for (const row of data) {
        if (row.kode_wilayah) {
          map.set(row.kode_wilayah, row.id)
        }
      }

      if (data.length < pageSize) break
      from += pageSize
    }
  }
  return map
}

async function getExistingProvinces() {
  const map = new Map() // kode_wilayah -> id
  let from = 0
  const pageSize = 1000
  while (true) {
    const { data, error } = await supabase
      .from('wilayah')
      .select('id, kode_wilayah')
      .is('parent_id', null)
      .range(from, from + pageSize - 1)

    if (error) throw error
    if (!data || data.length === 0) break

    for (const row of data) {
      if (row.kode_wilayah) {
        map.set(row.kode_wilayah, row.id)
      }
    }

    if (data.length < pageSize) break
    from += pageSize
  }
  return map
}

// â”€â”€ 6. Helper Insert Batch Idempoten â”€â”€
async function insertBatch(rows) {
  const insertedMap = new Map() // kode_wilayah -> id
  if (rows.length === 0) return insertedMap

  for (let i = 0; i < rows.length; i += BATCH_INSERT_SIZE) {
    const chunk = rows.slice(i, i + BATCH_INSERT_SIZE)
    const { data, error } = await supabase
      .from('wilayah')
      .insert(chunk)
      .select('id, kode_wilayah')

    if (error) {
      throw new Error(`Gagal batch insert ke tabel wilayah: ${error.message}`)
    }

    if (data) {
      for (const item of data) {
        insertedMap.set(item.kode_wilayah, item.id)
      }
    }
  }
  return insertedMap
}

// â”€â”€ 7. Logika Utama Sinkronisasi â”€â”€
async function main() {
  console.log('=================================================================')
  console.log('ðŸš€ MEMULAI SINKRONISASI WILAYAH INDONESIA DARI WILAYAH.ID')
  console.log(`ðŸ“¡ Supabase URL: ${supabaseUrl}`)
  console.log('=================================================================')

  // Argumen opsional: --prov=31 untuk hanya memproses kode provinsi tertentu
  const provArg = process.argv.find((arg) => arg.startsWith('--prov='))
  const targetProvCode = provArg ? provArg.split('=')[1] : null

  // 1. Ambil seluruh Provinsi dari API
  console.log('\n[1/4] Mengambil daftar Provinsi dari wilayah.id...')
  const apiProvinces = await fetchWithRetry(`${BASE_URL}/provinces.json`)
  console.log(`Ditemukan ${apiProvinces.length} provinsi di wilayah.id.`)

  // Ambil provinsi eksisting di Supabase
  const existingProvMap = await getExistingProvinces()

  // Filter provinsi yang perlu diinsert
  const provToInsert = []
  for (const prov of apiProvinces) {
    if (!existingProvMap.has(prov.code)) {
      provToInsert.push({
        nama_wilayah: prov.name.trim().toUpperCase(),
        tingkat: 'DPD',
        parent_id: null,
        kode_wilayah: prov.code,
      })
    }
  }

  if (provToInsert.length > 0) {
    console.log(`Menyimpan ${provToInsert.length} provinsi baru ke database...`)
    const newlyInserted = await insertBatch(provToInsert)
    for (const [code, id] of newlyInserted.entries()) {
      existingProvMap.set(code, id)
    }
  } else {
    console.log('Semua provinsi sudah tersimpan di database.')
  }

  // Pilih provinsi yang akan diproses
  const provincesToProcess = targetProvCode
    ? apiProvinces.filter((p) => p.code === targetProvCode)
    : apiProvinces

  if (provincesToProcess.length === 0) {
    console.warn(`[WARN] Tidak ada provinsi yang cocok dengan filter --prov=${targetProvCode}`)
    process.exit(0)
  }

  let totalKabSynced = 0
  let totalKecSynced = 0
  let totalDesaSynced = 0

  // 2. Iterasi per Provinsi
  for (let pIdx = 0; pIdx < provincesToProcess.length; pIdx++) {
    const prov = provincesToProcess[pIdx]
    const provId = existingProvMap.get(prov.code)
    const progressLabel = `[${pIdx + 1}/${provincesToProcess.length}]`

    console.log(`\n-----------------------------------------------------------------`)
    console.log(`${progressLabel} Memproses Provinsi: ${prov.name} (Kode: ${prov.code}, ID: ${provId})`)

    // A. Ambil Kabupaten/Kota untuk Provinsi ini
    const apiRegencies = await fetchWithRetry(`${BASE_URL}/regencies/${prov.code}.json`)
    const existingKabMap = await getExistingByParentIds([provId], 'DPC')

    const kabToInsert = []
    for (const reg of apiRegencies) {
      if (!existingKabMap.has(reg.code)) {
        kabToInsert.push({
          nama_wilayah: reg.name.trim().toUpperCase(),
          tingkat: 'DPC',
          parent_id: provId,
          kode_wilayah: reg.code,
        })
      }
    }

    if (kabToInsert.length > 0) {
      const newlyInserted = await insertBatch(kabToInsert)
      for (const [code, id] of newlyInserted.entries()) {
        existingKabMap.set(code, id)
      }
    }
    totalKabSynced += apiRegencies.length

    // B. Ambil Kecamatan untuk seluruh Kabupaten/Kota di Provinsi ini
    const kabList = apiRegencies.map((reg) => ({
      ...reg,
      id: existingKabMap.get(reg.code),
    }))

    // Ambil kecamatan dari API dengan concurrency 5
    const apiDistrictsNested = await mapConcurrent(kabList, MAX_CONCURRENCY, async (kab) => {
      const districts = await fetchWithRetry(`${BASE_URL}/districts/${kab.code}.json`)
      return districts.map((d) => ({
        ...d,
        regency_code: kab.code,
        parent_id: kab.id,
      }))
    })
    const apiDistricts = apiDistrictsNested.flat()

    const kabIds = kabList.map((k) => k.id).filter(Boolean)
    const existingKecMap = await getExistingByParentIds(kabIds, 'DPS')

    const kecToInsert = []
    for (const d of apiDistricts) {
      if (!existingKecMap.has(d.code)) {
        kecToInsert.push({
          nama_wilayah: d.name.trim().toUpperCase(),
          tingkat: 'DPS',
          parent_id: d.parent_id,
          kode_wilayah: d.code,
        })
      }
    }

    if (kecToInsert.length > 0) {
      const newlyInserted = await insertBatch(kecToInsert)
      for (const [code, id] of newlyInserted.entries()) {
        existingKecMap.set(code, id)
      }
    }
    totalKecSynced += apiDistricts.length

    // C. Ambil Desa/Kelurahan untuk seluruh Kecamatan di Provinsi ini
    const kecList = apiDistricts.map((d) => ({
      ...d,
      id: existingKecMap.get(d.code),
    }))

    // Ambil desa dari API dengan concurrency 5
    const apiVillagesNested = await mapConcurrent(kecList, MAX_CONCURRENCY, async (kec) => {
      const villages = await fetchWithRetry(`${BASE_URL}/villages/${kec.code}.json`)
      return villages.map((v) => ({
        ...v,
        district_code: kec.code,
        parent_id: kec.id,
      }))
    })
    const apiVillages = apiVillagesNested.flat()

    const kecIds = kecList.map((k) => k.id).filter(Boolean)
    const existingDesaMap = await getExistingByParentIds(kecIds, 'DPSS')

    const desaToInsert = []
    for (const v of apiVillages) {
      if (!existingDesaMap.has(v.code)) {
        desaToInsert.push({
          nama_wilayah: v.name.trim().toUpperCase(),
          tingkat: 'DPSS',
          parent_id: v.parent_id,
          kode_wilayah: v.code,
        })
      }
    }

    if (desaToInsert.length > 0) {
      const newlyInserted = await insertBatch(desaToInsert)
      for (const [code, id] of newlyInserted.entries()) {
        existingDesaMap.set(code, id)
      }
    }
    totalDesaSynced += apiVillages.length

    console.log(
      `âœ… Provinsi ${prov.name} selesai: ${apiRegencies.length} Kab/Kota, ${apiDistricts.length} Kecamatan, ${apiVillages.length} Desa.`
    )
  }

  console.log('\n=================================================================')
  console.log('ðŸŽ‰ SINKRONISASI WILAYAH SELESAI DENGAN SUKSES!')
  console.log(`Total Diproses: ${totalKabSynced} Kab/Kota, ${totalKecSynced} Kecamatan, ${totalDesaSynced} Desa/Kelurahan.`)
  console.log('=================================================================')
}

main().catch((err) => {
  console.error('\nâŒ Terjadi kesalahan fatal saat sinkronisasi:', err)
  process.exit(1)
})
