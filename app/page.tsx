import Link from 'next/link'
import SitePage from '@/components/SitePage'
import { getSiteData } from '@/app/_lib/site-data'
import PackageCatalog from '@/components/PackageCatalog'

export const dynamic = 'force-dynamic'

const shortcuts = [
  { href: '/layanan', icon: '✦', title: 'Layanan & Harga', desc: 'Pilih jasa dan lihat harga.' },
  { href: '/portofolio', icon: '▣', title: 'Portofolio', desc: 'Lihat contoh hasil editing.' },
  { href: '/lacak', icon: '⌕', title: 'Cek Pesanan', desc: 'Pantau status pesananmu.' },
  { href: '/bantuan', icon: '?', title: 'Bantuan', desc: 'Temukan jawaban atau hubungi admin.' },
]

export default async function Home() {
  const { settings, packages, packagesError } = await getSiteData()
  return <SitePage brand={settings.brand} whatsapp={settings.whatsapp}>
    {settings.announcement && <div className="mb-6 rounded-xl border border-blue-400/20 bg-blue-950/30 px-4 py-3 text-center text-sm text-sky-200">{settings.announcement}</div>}
    <section className="sonic-hero home-hero relative min-h-[420px] sm:min-h-[470px] p-6 sm:p-12 flex items-center">
      <div className="sonic-orbit pointer-events-none" aria-hidden="true"><div className="sonic-core" /></div>
      <div className="sonic-mascot pointer-events-none" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/sonic-blue-mascot.svg" alt="" className="h-full w-full object-contain drop-shadow-[0_22px_45px_rgba(0,110,255,.38)]" />
      </div>
      <div className="shadow-mascot pointer-events-none" aria-hidden="true"><img src="/sonic-shadow-mascot.svg" alt="" /></div>
      <div className="relative z-10 max-w-2xl home-hero-content">
        <span className="sonic-kicker home-hero-kicker">PAIIZENN CREATIVE SERVICE</span>
        <h1 className="home-hero-title mt-6 text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.06] text-white">{settings.hero_title || 'Jasa editing simpel, hasil maksimal.'}</h1>
        <p className="home-hero-desc mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">{settings.hero_desc || 'Pilih layanan, kirim bahan, dan biarkan PAIIZENN membantu kebutuhan editingmu.'}</p>
        <div className="home-hero-actions mt-8 flex flex-col sm:flex-row gap-3 max-w-sm">
          <Link href="/layanan" className="btn w-full sm:w-auto">Lihat Layanan <span>↗</span></Link>
          <Link href="/pesan" className="ghost w-full sm:w-auto">Pesan Sekarang</Link>
        </div>
      </div>
    </section>
    <section className="py-12 sm:py-16">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div><span className="sonic-kicker">MENU UTAMA</span><h2 className="text-2xl sm:text-3xl font-black text-white mt-3">Mau ke mana hari ini?</h2></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {shortcuts.map((item) => <Link key={item.href} href={item.href} className="glass-panel rounded-2xl p-5 hover:border-sky-400/50 transition-colors group">
          <span className="w-11 h-11 rounded-xl bg-blue-500/15 border border-blue-400/20 text-sky-300 flex items-center justify-center text-xl font-black">{item.icon}</span>
          <h3 className="text-white font-bold mt-4 group-hover:text-sky-300">{item.title}</h3>
          <p className="text-sm text-slate-400 mt-1">{item.desc}</p>
        </Link>)}
      </div>
    </section>
    <section className="py-8 sm:py-12">
      <div className="text-center mb-7">
        <span className="sonic-kicker">PAKET PILIHAN</span>
        <h2 className="text-2xl sm:text-3xl font-black text-white mt-3">Layanan & Harga</h2>
        <p className="text-sm text-slate-400 mt-2">Paket dan harga terbaru dari PAIIZENN.</p>
      </div>
      <PackageCatalog packages={packages} packagesError={packagesError} />
      <div className="text-center mt-7">
        <Link href="/layanan" className="ghost inline-flex px-5 py-3 rounded-xl">Lihat Semua Layanan ↗</Link>
      </div>
    </section>
    <section className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
      <div><h2 className="text-xl sm:text-2xl font-black text-white">Sudah tahu mau pesan apa?</h2><p className="text-sm text-slate-400 mt-1">Langsung isi formulir singkat. Tidak perlu membuat akun.</p></div>
      <Link href="/pesan" className="btn w-full sm:w-auto">Mulai Pesanan ↗</Link>
    </section>
  </SitePage>
}
