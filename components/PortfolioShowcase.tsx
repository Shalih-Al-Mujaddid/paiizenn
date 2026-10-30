'use client'

import { useState } from 'react'

export default function PortfolioShowcase() {
  const [filter, setFilter] = useState('Semua')

  const items = [
    {
      id: 1,
      title: 'Video Kolaborasi Gaming Highlight',
      category: 'Video',
      tag: 'Shorts & TikTok',
      stats: '150K+ Views',
      desc: 'Ritme beat sync, sound effects jedag-jedug, subtitle animasi ekspresif.',
      gradient: 'from-cyan-600/30 to-blue-900/40',
      badge: '🔥 Trending',
    },
    {
      id: 2,
      title: 'YouTube Cinematic Vlog Story',
      category: 'Video',
      tag: 'Long-Form YouTube',
      stats: '4K Ultra HD',
      desc: 'Grading warna teal-orange sinematik, transisi mulus, dan audio mixing jernih.',
      gradient: 'from-indigo-600/30 to-purple-900/40',
      badge: '🎬 Sinematik',
    },
    {
      id: 3,
      title: 'Logo Identity & Mascot Squad',
      category: 'Desain',
      tag: 'Branding & Esport',
      stats: 'Vector Master',
      desc: 'Konsep logo maskot gaming modern dengan variasi warna gelap & terang.',
      gradient: 'from-amber-600/30 to-rose-900/40',
      badge: '🎨 Brand Identity',
    },
    {
      id: 4,
      title: 'Short Form Ads & Promo Produk',
      category: 'Video',
      tag: 'E-Commerce / Ads',
      stats: 'Tinggi Konversi',
      desc: 'Hook 3 detik pertama memikat, call-to-action dinamis untuk TikTok & Instagram Ads.',
      gradient: 'from-emerald-600/30 to-cyan-900/40',
      badge: '📈 Sales Booster',
    },
    {
      id: 5,
      title: 'Enhance & Color Grading Foto Portrait',
      category: 'Foto',
      tag: 'HD Retouching',
      stats: 'AI Sharpness',
      desc: 'Peningkatan detail tekstur kulit natural, perbaikan pencahayaan dan kontras tajam.',
      gradient: 'from-fuchsia-600/30 to-indigo-900/40',
      badge: '📸 Studio Quality',
    },
    {
      id: 6,
      title: 'Thumbnail YouTube CTR Tinggi',
      category: 'Desain',
      tag: 'YouTube CTR Booster',
      stats: '18% CTR Average',
      desc: 'Ekspresi dramatis, tipografi terbaca jelas di mobile, kontras warna memikat klik.',
      gradient: 'from-sky-600/30 to-blue-900/40',
      badge: '⚡ High CTR',
    },
  ]

  const filtered =
    filter === 'Semua' ? items : items.filter((x) => x.category === filter)

  return (
    <section id="portofolio" className="py-20 scroll-mt-16">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30">
          Karya Terbaik
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3">
          Portofolio &amp; Hasil Kreasi Kami
        </h2>
        <p className="text-slate-300 text-sm sm:text-base mt-2">
          Lihat berbagai gaya pengeditan visual yang telah membantu klien dan kreator meraih impresi maksimal.
        </p>

        {/* Filter buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
          {['Semua', 'Video', 'Foto', 'Desain'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === cat
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/30'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="group rounded-2xl border border-white/10 bg-panel/60 overflow-hidden hover:border-cyan-400/50 hover:shadow-2xl hover:shadow-cyan-500/10 transition-all duration-300 flex flex-col justify-between"
          >
            {/* Visual preview box */}
            <div
              className={`h-48 bg-gradient-to-tr ${item.gradient} p-5 flex flex-col justify-between relative overflow-hidden`}
            >
              <div className="flex items-center justify-between z-10">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-sm border border-white/10">
                  {item.tag}
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  {item.badge}
                </span>
              </div>

              {/* Play / visual symbol */}
              <div className="flex items-center justify-center my-auto z-10">
                <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white group-hover:scale-110 group-hover:bg-cyan-500 group-hover:text-slate-950 transition-all shadow-lg">
                  <svg className="w-5 h-5 fill-current ml-0.5" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>

              <div className="text-xs text-white/90 font-medium z-10 flex items-center justify-between">
                <span>Standar PAIIZENN</span>
                <span className="font-bold text-cyan-300">{item.stats}</span>
              </div>

              {/* Decorative blurred circle */}
              <div className="absolute -bottom-10 -right-10 w-36 h-36 bg-cyan-500/20 rounded-full blur-2xl group-hover:scale-125 transition-transform" />
            </div>

            {/* Content text */}
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-lg text-white group-hover:text-cyan-400 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-white/5 flex items-center justify-between">
                <span className="text-xs text-slate-400">Pengerjaan: 1–2 Hari</span>
                <a
                  href="#pesan"
                  className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                >
                  Pesan Gaya Ini &rarr;
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

