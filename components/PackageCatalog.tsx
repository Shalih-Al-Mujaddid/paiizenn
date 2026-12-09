'use client'

import { useState } from 'react'
import { rp, CONFIRM } from '@/lib/db'

export default function PackageCatalog({ packages }: { packages: any[] }) {
  const [activeCategory, setActiveCategory] = useState('Semua')

  const categories = [
    'Semua',
    ...Array.from(new Set(packages.map((p) => p.category || 'Video'))),
  ]

  const displayCategory = (category: string) =>
    category === 'Desain' ? 'Order AM' : category

  const filteredPackages =
    activeCategory === 'Semua'
      ? packages
      : packages.filter((p) => p.category === activeCategory)

  const handleSelectPackage = (pkgId: string) => {
    const formOnPage = document.getElementById('pesan')
    if (formOnPage) {
      window.dispatchEvent(new CustomEvent('select-package', { detail: pkgId }))
      formOnPage.scrollIntoView({ behavior: 'smooth' })
      return
    }
    window.location.href = `/pesan?paket=${encodeURIComponent(pkgId)}`
  }

  // Gunakan fitur dari database agar perubahan admin tampil di katalog pelanggan.
  // Fallback hanya dipakai untuk data lama yang belum memiliki kolom features.
  const getFeatures = (p: any): string[] => {
    if (Array.isArray(p.features)) {
      return p.features
        .filter((feature: unknown): feature is string => typeof feature === 'string')
        .map((feature: string) => feature.trim())
        .filter(Boolean)
    }

    if (p.category === 'Foto') {
      return [
        'Peningkatan Resolusi & Ketajaman AI',
        'Color Correction & Lighting Refine',
        'Pembersihan Noise & Blemish',
        'Format PNG / JPG High-Res',
      ]
    }
    if (p.category === 'Desain') {
      return [
        'Konsep Orisinal & Eksklusif',
        'File Vektor Master (AI/EPS/SVG)',
        'Versi Transparan & Resolusi Tinggi',
        'Revisi Fleksibel sampai Cocok',
      ]
    }
    return [
      'Pemotongan & Ritme Dinamis',
      'Color Grading Sinematik',
      'Efek Transisi & Sound FX Premium',
      'Subtitle / Caption Animasi Modern',
      'Export Full HD / 4K 60fps Siap Unggah',
    ]
  }

  return (
    <div>
      {/* Category Tabs */}
      <div className="mb-6 sm:mb-8 -mx-4 px-4 overflow-x-auto">
        <div className="flex w-max min-w-full sm:w-auto items-center justify-start sm:justify-center gap-2">
        {categories.map((cat) => (
          <button
            key={displayCategory(cat)}
            onClick={() => setActiveCategory(cat)}
            className={`shrink-0 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
              activeCategory === cat
                ? 'bg-gradient-to-r from-blue-600 to-sky-400 text-white shadow-lg shadow-blue-500/25 scale-105'
                : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white border border-white/5'
            }`}
          >
            {displayCategory(cat)}
          </button>
        ))}
        </div>
      </div>

      {/* Grid of Packages */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {filteredPackages.map((x: any) => {
          const isFeatured = x.is_popular === true || String(x.is_popular).trim().toLowerCase() === 'true' || x.is_popular === 1 || String(x.is_popular).trim() === '1'
          return (
            <div
              key={x.id}
              className={`relative rounded-2xl sm:rounded-[22px] p-4 sm:p-5 lg:p-6 transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1 ${
                isFeatured
                  ? 'glass-panel-glow border-sky-400/50 ring-1 ring-sky-400/20'
                  : 'glass-panel border-white/10 hover:border-sky-400/50 hover:shadow-xl hover:shadow-blue-500/10'
              }`}
            >
              {isFeatured && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-md whitespace-nowrap z-10">
                  ⭐ Paling Populer
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs uppercase tracking-wider font-bold px-2.5 py-1 rounded-lg bg-cyan-950/70 border border-cyan-500/30 text-cyan-300">
                    {displayCategory(x.category)}
                  </span>
                  <span className="text-xs text-slate-400">Garansi Revisi</span>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-white leading-snug group-hover:text-sky-300 transition-colors">
                  {x.name}
                </h3>
                <p className="text-[13px] sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  {x.description || 'Pengerjaan profesional dengan standar industri terkini.'}
                </p>

                <div className="my-4 pt-3 border-t border-white/10">
                  <div className="text-xl sm:text-2xl font-black text-white" style={{ color: 'var(--accent)' }}>
                    {x.price == null ? CONFIRM : rp(x.price)}
                  </div>
                  <span className="text-xs text-slate-400 mt-0.5 block">
                    {x.price == null ? 'Konsultasikan via WhatsApp' : 'Harga per paket pengerjaan'}
                  </span>
                </div>

                {/* Features list */}
                <ul className="space-y-1.5 mb-4 sm:mb-5 text-xs text-slate-300">
                  {getFeatures(x).map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <svg
                        className="w-4 h-4 text-sky-400 shrink-0 mt-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleSelectPackage(x.id)}
                className={`w-full min-h-11 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                  isFeatured
                    ? 'btn shadow-md shadow-cyan-500/30'
                    : 'ghost hover:bg-cyan-500/10 hover:border-cyan-400 text-white'
                }`}
              >
                <span>Pilih Paket Ini</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

