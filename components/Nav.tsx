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
    <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
      <Link href="/" className="flex items-center gap-2 min-w-0">
        <span className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-blue-800 flex items-center justify-center font-black text-white">P</span>
        <span className="font-black text-base sm:text-xl tracking-wider text-white truncate">{brand || 'PAIIZENN'}</span>
      </Link>
      <nav className="hidden lg:flex items-center gap-5">
        {navLinks.map(([href,label]) => <Link key={href} href={href} className="text-sm font-semibold text-slate-300 hover:text-sky-300">{label}</Link>)}
      </nav>
      <div className="hidden lg:flex items-center gap-2">
        <Link href="/admin" className="ghost text-xs">Admin</Link>
        <Link href="/pesan" className="btn text-xs">Pesan Sekarang</Link>
      </div>
      <button className="ghost lg:hidden w-11 h-11 px-0" aria-expanded={isOpen} aria-label="Buka menu" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? '✕' : '☰'}
      </button>
    </div>
    {isOpen && <nav className="lg:hidden border-t border-white/10 bg-[#070e18] p-3 space-y-1">
      {navLinks.map(([href,label]) => <Link key={href} href={href} onClick={() => setIsOpen(false)} className="block rounded-lg px-3 py-3 text-slate-200 hover:bg-white/5">{label}</Link>)}
      <Link href="/pesan" onClick={() => setIsOpen(false)} className="btn w-full">Pesan Sekarang</Link>
      <Link href="/admin" onClick={() => setIsOpen(false)} className="ghost w-full">Portal Admin</Link>
    </nav>}
  </header>
}
