import { anon } from '@/lib/db'

export const DEFAULT_SETTINGS: Record<string, string> = {
  brand: 'PAIIZENN',
  tagline: 'Jasa Edit Kreatif & Produksi Visual',
  hero_title: 'Jasa editing simpel, hasil tetap maksimal.',
  hero_desc: 'Pilih layanan, kirim bahan, dan biarkan tim PAIIZENN mengerjakannya.',
  cta: 'Pesan Sekarang',
  whatsapp: '6288242311963',
  footer: '© PAIIZENN. Semua hak dilindungi.',
  announcement: '',
}

// Keep fallback data aligned with the live catalog, including its popularity flags.
export const DEFAULT_PACKAGES = [
  { id: 'default-1', name: '1 Video Reels / TikTok', category: 'Video', description: 'Edit video pendek dengan ritme dinamis.', price: 5000, sort: 1, is_popular: true, features: [] },
  { id: 'default-2', name: 'Kolaborasi 2 Orang', category: 'Video', description: 'Edit video kolaborasi dua orang.', price: 8000, sort: 2, is_popular: true, features: [] },
  { id: 'default-3', name: 'Kolaborasi 3 Orang', category: 'Video', description: 'Edit video kolaborasi tiga orang.', price: 11000, sort: 3, is_popular: true, features: [] },
  { id: 'default-4', name: 'Kolaborasi 4 Orang', category: 'Video', description: 'Edit video kolaborasi empat orang.', price: 13000, sort: 4, is_popular: true, features: [] },
  { id: 'default-5', name: 'Kolaborasi 5 Orang', category: 'Video', description: 'Edit video kolaborasi lima orang.', price: 15000, sort: 5, is_popular: true, features: [] },
  { id: 'default-6', name: 'HD Foto Retouching', category: 'Foto', description: 'Peningkatan detail dan ketajaman foto.', price: null, sort: 6, is_popular: false, features: [] },
  { id: 'default-7', name: 'Desain Logo & Thumbnail', category: 'Desain', description: 'Desain logo, identitas visual, dan thumbnail.', price: null, sort: 7, is_popular: true, features: [] },
]

export async function getSiteData() {
  const db = anon()
  let settings: Record<string, string> = {}
  let packages: any[] = []

  try {
    const [
      { data: rows, error: settingsError },
      { data: rowsPackages, error: packagesError },
    ] = await Promise.all([
      db.from('settings').select('key,value'),
      db.from('packages').select('*').eq('status', 'active').order('sort'),
    ])

    if (settingsError) {
      console.error('[PAIIZENN] Failed to load public settings:', settingsError.message)
    } else if (rows?.length) {
      settings = Object.fromEntries(rows.map((row: any) => [row.key, row.value]))
    }

    if (packagesError) {
      console.error('[PAIIZENN] Failed to load public packages:', packagesError.message)
    } else if (rowsPackages?.length) {
      packages = rowsPackages.map((pkg: any) => ({
        ...pkg,
        is_popular: pkg.is_popular === true || pkg.is_popular === 1 || String(pkg.is_popular).trim().toLowerCase() === 'true' || String(pkg.is_popular).trim() === '1',
      }))
    }
  } catch (error) {
    console.error('[PAIIZENN] Supabase public data query failed:', error)
  }

  return {
    settings: { ...DEFAULT_SETTINGS, ...settings },
    packages: packages.length ? packages : DEFAULT_PACKAGES,
  }
}
