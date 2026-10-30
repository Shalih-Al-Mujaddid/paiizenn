'use client'

import { useState } from 'react'

export default function BeforeAfterPreview() {
  const [activeTab, setActiveTab] = useState<'after' | 'before'>('after')

  return (
    <section className="py-20 scroll-mt-16">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30">
          Transformasi Kualitas
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3">
          Perbedaan Sebelum &amp; Sesudah Edit
        </h2>
        <p className="text-slate-300 text-sm mt-2">
          Lihat bagaimana kami mengubah footage sederhana menjadi konten visual yang memikat dan profesional.
        </p>

        {/* Toggle Switch */}
        <div className="inline-flex p-1.5 rounded-xl bg-white/5 border border-white/10 mt-6 gap-1">
          <button
            onClick={() => setActiveTab('before')}
            className={`px-5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'before'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ❌ Sebelum Edit (Raw)
          </button>
          <button
            onClick={() => setActiveTab('after')}
            className={`px-5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'after'
                ? 'bg-cyan-500 text-slate-950 font-black shadow-lg shadow-cyan-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ✨ Sesudah Edit PAIIZENN
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          {/* Visual Showcase Card */}
          <div
            className={`h-72 sm:h-80 rounded-2xl p-6 flex flex-col justify-between transition-all duration-500 relative overflow-hidden border ${
              activeTab === 'after'
                ? 'bg-gradient-to-tr from-cyan-900/60 via-indigo-950/80 to-blue-900/50 border-cyan-400/40 shadow-xl shadow-cyan-500/10'
                : 'bg-gradient-to-tr from-slate-900 to-slate-950 border-slate-700/40 grayscale contrast-75'
            }`}
          >
            <div className="flex items-center justify-between z-10">
              <span
                className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                  activeTab === 'after'
                    ? 'bg-cyan-400 text-slate-950 shadow-md'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {activeTab === 'after' ? 'SIAP UNGGAH (VIRAL READY)' : 'BAHAN MENTAH (RAW)'}
              </span>
              <span className="text-xs text-white/80">
                {activeTab === 'after' ? '4K 60FPS' : '1080p Flat'}
              </span>
            </div>

            <div className="text-center z-10">
              <div
                className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center text-2xl transition-all shadow-lg ${
                  activeTab === 'after'
                    ? 'bg-cyan-500 text-slate-950 scale-110'
                    : 'bg-white/10 text-white'
                }`}
              >
                {activeTab === 'after' ? '⚡' : '📹'}
              </div>
              <p className="text-sm font-bold text-white mt-3">
                {activeTab === 'after'
                  ? 'Color Graded + Beat Sync + Subtitle'
                  : 'Footage Mentah Tanpa Efek'}
              </p>
            </div>

            <div className="z-10 flex items-center justify-between text-xs text-slate-300 border-t border-white/10 pt-3">
              <span>Retensi Penonton:</span>
              <span
                className={`font-bold ${
                  activeTab === 'after' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {activeTab === 'after' ? 'Tinggi (+85%)' : 'Rendah (~20%)'}
              </span>
            </div>

            {/* Glowing background blob */}
            {activeTab === 'after' && (
              <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
            )}
          </div>

          {/* Checklist Comparison */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white">
              {activeTab === 'after'
                ? 'Fitur Tambahan Hasil Edit PAIIZENN:'
                : 'Kendala Footage Mentahan:'}
            </h3>

            {activeTab === 'after' ? (
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  'Pemotongan dead-air & ritme video yang seru tanpa rasa bosan',
                  'Subtitle pop-up animasi dinamis (mudah dibaca di TikTok/Reels)',
                  'Color grading sinematik agar tone warna hidup dan memanjakan mata',
                  'Sound design & sound effects (SFX) yang sinkron dengan aksi video',
                  'Export tajam kualitas tinggi tanpa buram setelah diunggah ke medsos',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="space-y-3 text-sm text-slate-400">
                {[
                  'Banyak jeda hening (dead-air) yang membuat penonton cepat scroll',
                  'Warna flat dan pucat tanpa atmosfer visual yang menonjol',
                  'Audio tidak seimbang, noise latar belakang mengganggu',
                  'Tidak ada transisi atau penekanan pada momen penting',
                  'Penonton kesulitan menangkap inti video tanpa subtitle',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                      ✕
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-4">
              <a href="#pesan" className="btn text-sm px-6 py-2.5 rounded-xl font-bold inline-flex">
                Ubah Videomu Sekarang &rarr;
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

