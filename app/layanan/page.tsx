import Link from 'next/link'
import SitePage from '@/components/SitePage'
import { getSiteData } from '@/app/_lib/site-data'

export const dynamic = 'force-dynamic'

export default async function LayananPage() {
  const { settings } = await getSiteData()
  return <SitePage brand={settings.brand} whatsapp={settings.whatsapp}>
    <section className="max-w-3xl mx-auto text-center py-12 sm:py-20">
      <span className="sonic-kicker">PAIIZENN SERVICES</span>
      <h1 className="text-3xl sm:text-5xl font-black text-white mt-5">Layanan PAIIZENN</h1>
      <p className="text-slate-400 mt-3">Pilih layanan langsung melalui formulir pemesanan.</p>
      <Link href="/pesan" className="btn inline-flex mt-8">Mulai Pesanan ↗</Link>
    </section>
  </SitePage>
}
