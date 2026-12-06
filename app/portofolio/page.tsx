import SitePage from '@/components/SitePage'
import PortfolioShowcase from '@/components/PortfolioShowcase'
import BeforeAfterPreview from '@/components/BeforeAfterPreview'
import TestimonialsSection from '@/components/TestimonialsSection'
import { getSiteData } from '@/app/_lib/site-data'

export const dynamic = 'force-dynamic'

export default async function PortofolioPage() {
  const { settings } = await getSiteData()
  return <SitePage brand={settings.brand} whatsapp={settings.whatsapp}>
    <div className="text-center max-w-3xl mx-auto mb-8">
      <span className="sonic-kicker">OUR WORK</span>
      <h1 className="text-3xl sm:text-5xl font-black text-white mt-5">Portofolio PAIIZENN</h1>
      <p className="text-slate-400 mt-3">Lihat contoh gaya dan hasil pengerjaan kami.</p>
    </div>
    <BeforeAfterPreview />
    <PortfolioShowcase />
    <TestimonialsSection />
  </SitePage>
}
