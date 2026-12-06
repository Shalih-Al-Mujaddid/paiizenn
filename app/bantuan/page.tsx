import SitePage from '@/components/SitePage'
import FAQSection from '@/components/FAQSection'
import { getSiteData } from '@/app/_lib/site-data'

export const dynamic = 'force-dynamic'

export default async function BantuanPage() {
  const { settings } = await getSiteData()
  return <SitePage brand={settings.brand} whatsapp={settings.whatsapp}>
    <FAQSection whatsapp={settings.whatsapp} />
  </SitePage>
}
