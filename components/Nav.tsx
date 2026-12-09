'use client'

import { useState } from 'react'
import Link from 'next/link'

const navLinks = [
  ['/','Beranda'],
  ['/layanan','Layanan'],
  ['/portofolio','Portofolio'],
  ['/lacak','Cek Pesanan'],
  ['/bantuan','Bantuan'],
]

export default function Nav({ brand }: { brand: string }) {
  const [isOpen, setIsOpen] = useState(false)
  return <header className="sticky top-0 z-50 glass-panel border-b border-white/10 bg-[#05070d]/90 backdrop-blur-md">
    <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-14 sm:min-h-16 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-3">
      <Link href="/" className="flex items-center gap-2 min-w-0">
        <span className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-blue-800 flex items-center justify-center font-black text-white shadow-lg shadow-blue-500/20">P</span>
        <span className="min-w-0 flex flex-col leading-tight"><span className="font-black text-base sm:text-xl tracking-[.12em] text-white truncate">{brand || 'PAIIZENN'}</span><span className="mt-1 hidden sm:block text-[9px] font-bold tracking-[.24em] text-sky-300/75">CREATIVE SERVICE</span></span>
      </Link>
      <nav className="hidden lg:flex items-center gap-5">
        {navLinks.map(([href,label]) => <Link key={href} href={href} className="text-sm font-semibold text-slate-300 hover:text-sky-300">{label}</Link>)}
      </nav>
      <div className="hidden lg:flex items-center gap-2">
        <Link href="/admin" className="ghost text-xs">Admin</Link>
        <Link href="/pesan" className="btn text-xs">Pesan Sekarang</Link>
      </div>
      <button className="ghost lg:hidden w-10 h-10 min-w-10 shrink-0 px-0 rounded-xl" aria-expanded={isOpen} aria-label="Buka menu" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? '✕' : '☰'}
      </button>
    </div>
    {isOpen && <nav className="lg:hidden border-t border-sky-400/15 bg-[#050b16]/95 backdrop-blur-xl p-3 space-y-1 shadow-2xl">
      {navLinks.map(([href,label]) => <Link key={href} href={href} onClick={() => setIsOpen(false)} className="block min-h-11 rounded-xl px-3 py-3 text-sm font-semibold text-slate-200 hover:bg-sky-400/10 hover:text-white transition-colors">{label}</Link>)}
      <Link href="/pesan" onClick={() => setIsOpen(false)} className="btn w-full">Pesan Sekarang</Link>
      <Link href="/admin" onClick={() => setIsOpen(false)} className="ghost w-full">Portal Admin</Link>
    </nav>}
  </header>
}
