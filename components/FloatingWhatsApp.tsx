'use client'

import { useState } from 'react'

export default function FloatingWhatsApp({ whatsapp }: { whatsapp: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const waNum = (whatsapp || '6288242311963').replace(/\D/g, '')

  return (
    <div className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
      {/* Popover Bubble */}
      {isOpen && (
        <div className="mb-3 w-72 sm:w-80 rounded-2xl p-4 glass-panel border border-cyan-500/30 shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm">
                💬
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Admin PAIIZENN</h4>
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online &amp; Siap Melayani
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white text-xs p-1"
            >
              ✕
            </button>
          </div>

          <p className="text-xs text-slate-300 py-3 leading-relaxed">
            Halo! Ada yang bisa kami bantu seputar kebutuhan edit video atau visual Anda?
          </p>

          <a
            href={`https://wa.me/${waNum}?text=${encodeURIComponent(
              'Halo admin PAIIZENN, saya ingin konsultasi seputar layanan editing video/desain.'
            )}`}
            target="_blank"
            rel="noreferrer"
            className="btn w-full text-xs py-2.5 rounded-xl font-bold flex items-center justify-center gap-2"
          >
            <span>Mulai Chat via WhatsApp</span>
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </a>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Hubungi Admin WhatsApp"
        className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/30 flex items-center justify-center transition-all duration-300 hover:scale-110 relative group"
      >
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-cyan-400 border-2 border-[#040816] rounded-full animate-ping" />
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-cyan-400 border-2 border-[#040816] rounded-full" />
        
        <svg className="w-7 h-7 fill-slate-950" viewBox="0 0 24 24">
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
        </svg>
      </button>
    </div>
  )
}

