import Link from 'next/link'
import Nav from '@/components/Nav'
import PackageCatalog from '@/components/PackageCatalog'
import OrderForm from '@/components/OrderForm'
import PortfolioShowcase from '@/components/PortfolioShowcase'
import BeforeAfterPreview from '@/components/BeforeAfterPreview'
import TestimonialsSection from '@/components/TestimonialsSection'
import OrderTracker from '@/components/OrderTracker'
import FAQSection from '@/components/FAQSection'
import FloatingWhatsApp from '@/components/FloatingWhatsApp'
import AIChatAssistant from '@/components/AIChatAssistant'
import { anon } from '@/lib/db'

export const dynamic = 'force-dynamic'

const DEFAULT_SETTINGS: Record<string, string> = {
  brand: 'paizennofficial',
  tagline: 'Jasa Edit Kreatif & Produksi Visual',
  hero_title: 'Edit video dan visual yang terasa dari masa depan',
  hero_desc:
    'Kirim bahan mentahmu, kami racik dengan transisi dinamis, color grading sinematik, dan sound design memikat siap viral.',
  cta: 'Pesan Sekarang',
  whatsapp: '6288242311963',
  wa_template:
    'Halo admin PAIIZENN, saya {nama} ingin memesan {paket} x{jumlah}. Total: {total}. Link/referensi: {link}. Catatan: {catatan}',
  footer: '© PAIIZENN. Semua hak dilindungi.',
  accent: '#22d3ee',
  announcement: '🔥 Promo Spesial: Gratis Revisi 2x & Konsultasi Ide Konten!',
}

const DEFAULT_PACKAGES = [
  {
    id: 'default-1',
    name: '1 Video Reels / TikTok',
    category: 'Video',
    description: 'Edit 1 video durasi hingga 60 detik dengan ritme dinamis dan subtitle animasi.',
    price: 5000,
    sort: 1,
  },
  {
    id: 'default-2',
    name: 'Kolaborasi 2 Orang',
    category: 'Video',
    description: 'Edit video interaksi atau gameplay 2 sudut pandang dengan beat-sync mulus.',
    price: 8000,
    sort: 2,
  },
  {
    id: 'default-3',
    name: 'Kolaborasi 3 Orang',
    category: 'Video',
    description: 'Penyusunan multi-cam 3 creator dengan efek sound visual dramatis.',
    price: 11000,
    sort: 3,
  },
  {
    id: 'default-4',
    name: 'Kolaborasi 4 Orang',
    category: 'Video',
    description: 'Pengerjaan kolaborasi squad 4 sudut pandang lengkap dengan transisi cinematic.',
    price: 13000,
    sort: 4,
  },
  {
    id: 'default-5',
    name: 'Kolaborasi 5 Orang',
    category: 'Video',
    description: 'Paket lengkap video squad 5 orang dengan grading warna dan subtitle pop-up.',
    price: 15000,
    sort: 5,
  },
  {
    id: 'default-6',
    name: 'HD Foto Retouching',
    category: 'Foto',
    description: 'Peningkatan detail, pencahayaan, dan ketajaman foto kualitas tinggi.',
    price: null,
    sort: 6,
  },
  {
    id: 'default-7',
    name: 'Desain Logo & Thumbnail',
    category: 'Desain',
    description: 'Desain visual identitas brand, avatar maskot, dan thumbnail CTR tinggi.',
    price: null,
    sort: 7,
  },
]

export default async function Home() {
  const db = anon()
  let settingsMap: Record<string, string> = {}
  let packageList: any[] = []

  try {
    const [{ data: s, error: sErr }, { data: pk, error: pkErr }] = await Promise.all([
      db.from('settings').select('key,value'),
      db.from('packages').select('*').eq('status', 'active').order('sort'),
    ])

    if (!sErr && s && s.length > 0) {
      settingsMap = Object.fromEntries(s.map((r: any) => [r.key, r.value]))
    }
    if (!pkErr && pk && pk.length > 0) {
      packageList = pk
    }
  } catch (err) {
    console.error('Supabase query error:', err)
  }

  const c = { ...DEFAULT_SETTINGS, ...settingsMap }
  const packagesToDisplay = packageList.length > 0 ? packageList : DEFAULT_PACKAGES

  return (
    <div style={{ ['--accent' as any]: c.accent || '#22d3ee' }} className="relative min-h-screen flex flex-col">
      {/* Announcement Bar */}
      {c.announcement && (
        <div className="text-center text-xs sm:text-sm py-2 px-4 bg-gradient-to-r from-cyan-950/90 via-panel to-indigo-950/90 border-b border-cyan-500/20 text-cyan-200 flex items-center justify-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span>{c.announcement}</span>
        </div>
      )}

      {/* Header Navigation with Portal Admin link */}
      <Nav brand={c.brand || 'PAIIZENN'} />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 w-full">
        {/* HERO SECTION */}
        <section className="py-20 md:py-32 relative text-center flex flex-col items-center">
          {/* Glowing background aura */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-cyan-500/30 bg-cyan-950/40 text-cyan-300 text-xs sm:text-sm font-semibold mb-6">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>{c.tagline || 'Jasa Edit Kreatif & Visual'}</span>
          </div>

          {/* Hero Title */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight leading-tight max-w-4xl text-white">
            {c.hero_title}
          </h1>

          {/* Hero Description */}
          <p className="mt-6 text-slate-300 text-base sm:text-xl max-w-2xl leading-relaxed">
            {c.hero_desc}
          </p>

          {/* Hero CTA buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-10">
            <a href="#pesan" className="btn px-8 py-3.5 text-base font-extrabold rounded-xl shadow-lg">
              <span>{c.cta || 'Pesan Sekarang'}</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </a>
            <a href="#layanan" className="ghost px-7 py-3.5 text-base font-semibold rounded-xl">
              Lihat Layanan &amp; Harga
            </a>
          </div>

          {/* Trust stats badge */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 max-w-4xl w-full">
            {[
              ['500+', 'Video Selesai Dikerjakan'],
              ['4.9 / 5.0', 'Rating Kepuasan Klien'],
              ['1–2 Hari', 'Pengerjaan Cepat & Rapi'],
              ['2x Free', 'Garansi Revisi Fleksibel'],
            ].map(([stat, label], i) => (
              <div
                key={i}
                className="p-4 rounded-xl border border-white/5 bg-white/[0.02] backdrop-blur-sm text-center"
              >
                <div className="text-2xl sm:text-3xl font-extrabold text-cyan-400">{stat}</div>
                <div className="text-xs text-slate-400 mt-1">{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* LAYANAN DAN HARGA */}
        <section id="layanan" className="py-20 scroll-mt-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30">
              Pilihan Paket
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3">
              Layanan &amp; Paket Harga Terjangkau
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-2">
              Pilih paket yang sesuai dengan kebutuhan konten Anda. Klik salah satu paket untuk mengisi formulir pesanan langsung.
            </p>
          </div>

          {/* Interactive Catalog */}
          <PackageCatalog packages={packagesToDisplay} />
        </section>

        {/* BEFORE & AFTER SHOWCASE */}
        <BeforeAfterPreview />

        {/* PORTOFOLIO SHOWCASE */}
        <PortfolioShowcase />

        {/* TESTIMONIALS SECTION */}
        <TestimonialsSection />

        {/* CARA KERJA / 4 LANGKAH */}
        <section id="cara-kerja" className="py-20 scroll-mt-16">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30">
              Alur Pemesanan
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3">
              4 Langkah Mudah Pesan di PAIIZENN
            </h2>
            <p className="text-slate-300 text-sm mt-2">
              Proses ringkas, transparan, dan tanpa ribet dari bahan mentah hingga video siap unggah.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Pilih Paket & Isi Data',
                desc: 'Tentukan paket layanan yang Anda inginkan dan lengkapi formulir di bawah.',
                icon: '📝',
              },
              {
                step: '02',
                title: 'Kirim Bahan & Link',
                desc: 'Sertakan tautan Google Drive / Cloud berisi video mentah atau referensi gaya.',
                icon: '☁️',
              },
              {
                step: '03',
                title: 'Proses Edit & Preview',
                desc: 'Editor kami memotong, merapikan audio, grading warna, dan mengirim draft preview.',
                icon: '🎬',
              },
              {
                step: '04',
                title: 'Revisi & File Final',
                desc: 'Penyesuaian hingga cocok, lalu file final kualitas Full HD / 4K siap diunggah!',
                icon: '🚀',
              },
            ].map((step, idx) => (
              <div
                key={idx}
                className="glass-panel p-6 rounded-2xl border border-white/10 relative hover:border-cyan-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl">{step.icon}</span>
                    <span className="text-2xl font-black text-cyan-400/40">{step.step}</span>
                  </div>
                  <h3 className="font-bold text-white text-lg mb-2">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ORDER FORM SECTION */}
        <section id="pesan" className="py-20 scroll-mt-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30">
              Mulai Sekarang
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3">
              Kirim Rincian Pesanan Anda
            </h2>
            <p className="text-slate-300 text-sm mt-2">
              Pilih paket, sesuaikan jumlah, dan hubungi kami langsung via WhatsApp untuk konfirmasi instan.
            </p>
          </div>

          <OrderForm
            packages={packagesToDisplay}
            cta={c.cta || 'Pesan'}
            bankBca={c.bank_bca}
            bankDana={c.bank_dana}
            qrisNote={c.qris_note}
          />
        </section>

        {/* LACAK / CEK STATUS PESANAN */}
        <section id="lacak" className="py-20 scroll-mt-16">
          <OrderTracker />
        </section>

        {/* FAQ SECTION */}
        <FAQSection whatsapp={c.whatsapp || '6288242311963'} />
      </main>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-[#030612] py-12 mt-16 text-slate-400 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center font-bold text-white">
              P
            </div>
            <div>
              <span className="font-extrabold text-white text-base tracking-wider block">
                {c.brand || 'PAIIZENN'}
              </span>
              <span className="text-xs text-slate-500">{c.tagline}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm">
            <a href="#layanan" className="hover:text-white transition-colors">
              Layanan
            </a>
            <a href="#portofolio" className="hover:text-white transition-colors">
              Portofolio
            </a>
            <a href="#cara-kerja" className="hover:text-white transition-colors">
              Cara Kerja
            </a>
            <a href="#lacak" className="hover:text-white transition-colors">
              Lacak Pesanan
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              FAQ
            </a>
            {/* Quick Admin Portal Link in Footer */}
            <Link
              href="/admin"
              className="text-cyan-400 hover:text-cyan-300 font-semibold border-b border-cyan-400/30 pb-0.5 flex items-center gap-1"
            >
              <span>🛡️ Portal Admin</span>
            </Link>
          </div>

          <p className="text-xs text-slate-500 text-center md:text-right">
            {c.footer || '© PAIIZENN. Semua hak dilindungi.'}
          </p>
        </div>
      </footer>

      {/* Floating WhatsApp Quick Contact Button (Kanan Bawah) */}
      <FloatingWhatsApp whatsapp={c.whatsapp || '6288242311963'} />

      {/* Floating AI Jasdit Assistant (Kiri Bawah) */}
      <AIChatAssistant />
    </div>
  )
}
