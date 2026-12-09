import SitePage from '@/components/SitePage'
import OrderForm from '@/components/OrderForm'
import { getSiteData } from '@/app/_lib/site-data'

export const dynamic = 'force-dynamic'

export default async function PesanPage() {
  const { settings, packages, packagesError } = await getSiteData()
  return <SitePage brand={settings.brand} whatsapp={settings.whatsapp}>
    <section className="max-w-3xl mx-auto mb-8 text-center">
      <span className="sonic-kicker">ORDER PAIIZENN</span>
      <h1 className="text-3xl sm:text-4xl font-black text-white mt-5">Pesan jasa editing</h1>
      <p className="text-slate-400 mt-3">Isi data sekali, pilih paket, kirim bahan, lalu pesanan masuk ke admin.</p>
    </section>
    <OrderForm packages={packages} packagesError={packagesError} cta={settings.cta || 'Pesan'} bankBca={settings.bank_bca} bankDana={settings.bank_dana} qrisNote={settings.qris_note} />
  </SitePage>
}
