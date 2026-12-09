import SitePage from '@/components/SitePage'
import PackageCatalog from '@/components/PackageCatalog'
import { getSiteData } from '@/app/_lib/site-data'

export const dynamic = 'force-dynamic'

export default async function LayananPage() {
  const { settings, packages, packagesError } = await getSiteData()
  return <SitePage brand={settings.brand} whatsapp={settings.whatsapp}>
    <section className="max-w-3xl mx-auto text-center mb-10">
      <span className="sonic-kicker">PAIIZENN SERVICES</span>
      <h1 className="text-3xl sm:text-5xl font-black text-white mt-5">Pilih jasa yang kamu butuhkan.</h1>
      <p className="text-slate-400 mt-3">Lihat pilihan layanan dan harga, lalu tekan satu tombol untuk langsung memesan.</p>
    </section>
    <PackageCatalog packages={packages} packagesError={packagesError} />
  </SitePage>
}
