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
  qris_image: '',
}

export async function getSiteData() {
  const db = anon()
  let settings: Record<string, string> = {}
  let packages: any[] = []
  let packagesError: string | null = null

  try {
    const [
      { data: rows, error: settingsError },
      { data: rowsPackages, error: dbPackagesError },
    ] = await Promise.all([
      db.from('settings').select('key,value'),
      db.from('packages').select('*').eq('status', 'active').order('created_at', { ascending: true }).order('id', { ascending: true }),
    ])

    if (settingsError) {
      console.error('[PAIIZENN] Failed to load public settings:', settingsError.message)
    } else if (rows?.length) {
      settings = Object.fromEntries(rows.map((row: any) => [row.key, row.value]))
    }

    if (dbPackagesError) {
      console.error('[PAIIZENN] Failed to load public packages:', dbPackagesError)
      packagesError = dbPackagesError.message
    } else {
      packages = (rowsPackages ?? []).map((pkg: any) => ({
        ...pkg,
        is_popular: pkg.is_popular === true || pkg.is_popular === 1 || String(pkg.is_popular).trim().toLowerCase() === 'true' || String(pkg.is_popular).trim() === '1',
      }))
    }
  } catch (error: any) {
    console.error('[PAIIZENN] Supabase public data query failed:', error)
    packagesError = error?.message || 'Gagal menghubungkan ke database layanan.'
  }

  return {
    settings: { ...DEFAULT_SETTINGS, ...settings },
    packages,
    packagesError,
  }
}
