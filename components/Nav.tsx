'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function Nav({ brand }: { brand: string }) {
  const [isOpen, setIsOpen] = useState(false)

  const navLinks = [
    ['#', 'Beranda'],
    ['#layanan', 'Layanan'],
    ['#portofolio', 'Portofolio'],
    ['#cara-kerja', 'Cara Kerja'],
    ['#lacak', 'Cek Pesanan'],
    ['#faq', 'FAQ'],
  ]

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-white/10 bg-[#040816]/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <a href="#" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-sky-500 to-blue-800 flex items-center justify-center font-black text-white shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform">
            P
          </div>
          <span className="font-black text-lg sm:text-xl tracking-[.12em] text-white group-hover:text-sky-300 transition-colors">
            {brand || 'PAIIZENN'}
          </span>
        </a>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-6">
          {navLinks.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="text-[13px] font-semibold tracking-wide text-slate-300 hover:text-sky-300 transition-colors"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Action Buttons */}
        <div className="hidden sm:flex items-center gap-3">
          {/* Admin Page Link */}
          <Link
            href="/admin"
            className="ghost text-xs px-3 py-2 min-h-[38px] text-slate-300 hover:text-cyan-300 border-white/10 hover:border-blue-500/50 rounded-lg flex items-center gap-1.5"
            title="Buka Halaman Admin"
          >
            <svg
              className="w-3.5 h-3.5 text-cyan-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
            <span>Portal Admin</span>
          </Link>

          {/* Quick CTA */}
          <a
            href="#pesan"
            className="btn text-xs px-4 py-2 min-h-[38px] rounded-lg shadow-sm"
          >
            Pesan Sekarang
          </a>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex sm:hidden items-center gap-2">
          <Link
            href="/admin"
            className="ghost text-xs px-2.5 py-1.5 min-h-[36px] text-cyan-400 border-cyan-500/30 rounded-lg"
            title="Admin"
          >
            Admin
          </Link>
          <button
            className="ghost px-2.5 py-1.5 min-h-[36px] rounded-lg text-slate-300 hover:text-white"
            aria-expanded={isOpen}
            aria-label="Toggle menu navigasi"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="lg:hidden px-4 pt-2 pb-5 border-t border-white/10 bg-[#070e24] shadow-2xl space-y-1">
          {navLinks.map(([href, label]) => (
            <a
              key={href}
              href={href}
              onClick={() => setIsOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-slate-200 hover:bg-white/5 hover:text-cyan-400 font-medium transition-colors"
            >
              {label}
            </a>
          ))}
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            <Link
              href="/admin"
              onClick={() => setIsOpen(false)}
              className="ghost w-full justify-center text-sm py-2"
            >
              🛡️ Masuk Portal Admin
            </Link>
            <a
              href="#pesan"
              onClick={() => setIsOpen(false)}
              className="btn w-full justify-center text-sm py-2"
            >
              Pesan Sekarang
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
