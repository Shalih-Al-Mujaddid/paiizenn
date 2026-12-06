import SitePage from '@/components/SitePage'
import OrderTracker from '@/components/OrderTracker'
import { getSiteData } from '@/app/_lib/site-data'

export const dynamic = 'force-dynamic'

export default async function LacakPage() {
  const { settings } = await getSiteData()
  return <SitePage brand={settings.brand} whatsapp={settings.whatsapp}>
    <section className="max-w-3xl mx-auto text-center mb-8">
      <span className="sonic-kicker">ORDER STATUS</span>
      <h1 className="text-3xl sm:text-4xl font-black text-white mt-5">Cek pesananmu</h1>
      <p className="text-slate-400 mt-3">Masukkan nama yang digunakan saat memesan untuk melihat status terbaru.</p>
    </section>
    <OrderTracker />
  </SitePage>
}
