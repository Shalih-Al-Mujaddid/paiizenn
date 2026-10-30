'use client'

export default function TestimonialsSection() {
  const testimonials = [
    {
      name: 'Aldo Wicaksana',
      role: 'Content Creator TikTok (320K Followers)',
      avatar: '🎮',
      text: 'Gila sih, pesen edit video kolaborasi di PAIIZENN hasilnya langsung pas di ketukan musiknya. Subtitle-nya rapi banget dan videonya tembus FYP 800K views dalam 2 hari!',
      rating: 5,
      date: '2 hari yang lalu',
    },
    {
      name: 'Sarah Amanda',
      role: 'Owner Fashion Brand Lokal',
      avatar: '👗',
      text: 'Pengerjaannya beneran kilat 1 hari beres. Video promo produk saya jadi keliatan premium dan sinematik banget. Pelayanannya ramah dan garansi revisinya beneran fleksibel.',
      rating: 5,
      date: 'Minggu lalu',
    },
    {
      name: 'Dimas Setiawan',
      role: 'YouTuber Gaming & Streamer',
      avatar: '🔥',
      text: 'Udah langganan 5 bulan buat potong highlight streaming Twitch ke YouTube Shorts. Sound effect dan transisinya selalu pas, viewer retensinya naik drastis.',
      rating: 5,
      date: '2 minggu lalu',
    },
  ]

  return (
    <section className="py-20 scroll-mt-16">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30">
          Ulasan Klien
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3">
          Apa Kata Mereka Tentang PAIIZENN
        </h2>
        <p className="text-slate-300 text-sm mt-2">
          Kepuasan dan hasil visual terbaik adalah prioritas utama setiap proyek yang kami tangani.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
        {testimonials.map((t, idx) => (
          <div
            key={idx}
            className="glass-panel p-6 rounded-3xl border border-white/10 hover:border-cyan-400/40 transition-all duration-300 flex flex-col justify-between"
          >
            <div>
              {/* Stars */}
              <div className="flex items-center gap-1 text-amber-400 mb-4">
                {[...Array(t.rating)].map((_, i) => (
                  <span key={i} className="text-base">
                    ★
                  </span>
                ))}
                <span className="text-xs text-slate-400 ml-2">{t.date}</span>
              </div>

              <p className="text-slate-200 text-sm leading-relaxed italic">
                &ldquo;{t.text}&rdquo;
              </p>
            </div>

            <div className="flex items-center gap-3 pt-5 mt-5 border-t border-white/10">
              <div className="w-10 h-10 rounded-full bg-cyan-950 border border-cyan-500/30 flex items-center justify-center text-lg">
                {t.avatar}
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">{t.name}</h4>
                <p className="text-xs text-cyan-300/80">{t.role}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

