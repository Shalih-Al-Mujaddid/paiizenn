'use client'

import Nav from '@/components/Nav'
import FloatingWhatsApp from '@/components/FloatingWhatsApp'
import AIChatAssistant from '@/components/AIChatAssistant'

export default function SitePage({ children, brand = 'PAIIZENN', whatsapp = '6288242311963' }: {
  children: React.ReactNode
  brand?: string
  whatsapp?: string
}) {
  return (
    <div className="site-shell relative min-h-screen flex flex-col">
      <Nav brand={brand} />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full">{children}</main>
      <footer className="border-t border-white/10 bg-[#03060c] py-8 text-slate-400 text-sm mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <strong className="text-white tracking-wider">{brand}</strong>
          <span className="text-xs">Jasa editing tanpa ribet.</span>
          <a className="text-xs text-sky-400" href="/admin">Portal Admin</a>
        </div>
      </footer>
      <FloatingWhatsApp whatsapp={whatsapp} />
      <AIChatAssistant />
    </div>
  )
}
