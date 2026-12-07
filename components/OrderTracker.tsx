'use client'

import { useState } from 'react'
import { rp, CONFIRM } from '@/lib/db'

export default function OrderTracker() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<any[] | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [activeInvoice, setActiveInvoice] = useState<any | null>(null)
  const [celebrationOrder, setCelebrationOrder] = useState<any | null>(null)
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null)

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim() || query.trim().length < 2) {
      setErrorMsg('Masukkan minimal 2 karakter nama pemesan.')
      return
    }

    setLoading(true)
    setErrorMsg('')
    setResults(null)

    try {
      const res = await fetch(`/api/orders/track?q=${encodeURIComponent(query.trim())}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal mencari data pesanan.')
      setResults(data.orders || [])
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat melacak pesanan.')
    } finally {
      setLoading(false)
    }
  }

  async function confirmReceived(item: any) {
    if (!item.receiptToken || confirmingOrderId) return
    setConfirmingOrderId(item.id)
    try {
      const res = await fetch('/api/orders/received', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, token: item.receiptToken }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal mengonfirmasi penerimaan.')
      setResults((current) => (current || []).map((order) =>
        order.id === item.id ? { ...order, customer_received: true, receiptToken: null } : order
      ))
      openDownloadCelebration(item)
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat mengonfirmasi pesanan.')
    } finally {
      setConfirmingOrderId(null)
    }
  }

  function openDownloadCelebration(item: any) {
    setCelebrationOrder(item)
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const message = new SpeechSynthesisUtterance(
      `Yeay, hasil editan untuk ${item.customer} sudah selesai! Terima kasih sudah mempercayakan pesananmu kepada Paiizenn. Silakan unduh video finalmu!`
    )
    message.lang = 'id-ID'
    message.rate = 0.94
    message.pitch = 1.08
    window.speechSynthesis.speak(message)
  }

  const getEstimatedCompletion = (item: any) => {
    if (item.status === 'selesai') return 'Telah Selesai ✓'
    if (item.status === 'dibatalkan') return 'Pesanan Dibatalkan'

    const created = new Date(item.created_at)
    const isExpress =
      Array.isArray(item.addons) &&
      item.addons.some(
        (a: any) =>
          a.id === 'express_rush' ||
          (typeof a.name === 'string' && a.name.toLowerCase().includes('kilat'))
      )

    if (isExpress) {
      const est = new Date(created.getTime() + 12 * 60 * 60 * 1000)
      return `⚡ Kilat: Selesai <12 Jam (Est. ${est.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
      })} pk ${est.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})`
    }

    const est1 = new Date(created.getTime() + 24 * 60 * 60 * 1000)
    const est2 = new Date(created.getTime() + 48 * 60 * 60 * 1000)
    return `⏱️ Est. Selesai: 24–48 Jam (${est1.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
    })} – ${est2.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })})`
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'baru':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
            ⏳ Pesanan Diterima
          </span>
        )
      case 'diproses':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
            ⚙️ Sedang Dikerjakan
          </span>
        )
      case 'selesai':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            ✅ Selesai
          </span>
        )
      case 'dibatalkan':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
            ❌ Dibatalkan
          </span>
        )
      default:
        return (
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-500/20 text-slate-300">
            {status}
          </span>
        )
    }
  }

  return (
    <div className="glass-panel rounded-2xl p-6 sm:p-8 max-w-3xl mx-auto border border-white/10 shadow-xl">
      <div className="text-center mb-6">
        <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30">
          Status Real-Time
        </span>
        <h3 className="text-2xl font-bold text-white mt-3">Lacak Status Pesanan Anda</h3>
        <p className="text-sm text-slate-400 mt-1">
          Cari pesanan Anda menggunakan nama yang didaftarkan saat pemesanan.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          className="inp flex-1"
          placeholder="Ketik nama Anda (contoh: Budi / Reza / Zen)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="btn sm:w-auto w-full px-6 whitespace-nowrap" disabled={loading}>
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4 text-slate-900" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Mencari...
            </span>
          ) : (
            '🔍 Cek Status'
          )}
        </button>
      </form>

      {errorMsg && (
        <div className="mt-4 p-3 rounded-lg bg-red-950/40 border border-red-800 text-red-300 text-sm">
          {errorMsg}
        </div>
      )}

      {results !== null && (
        <div className="mt-6 space-y-4">
          {results.length === 0 ? (
            <div className="text-center p-6 border border-white/5 rounded-xl bg-white/[0.02]">
              <p className="text-slate-400 text-sm">
                Tidak ditemukan pesanan dengan nama &quot;{query}&quot;. Pastikan nama sesuai dengan yang diisi di formulir.
              </p>
            </div>
          ) : (
            results.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] flex flex-col gap-3 hover:border-cyan-500/40 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-base">{item.customer}</h4>
                      <span className="text-xs text-slate-400">
                        ({new Date(item.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })})
                      </span>
                    </div>
                    <p className="text-sm text-cyan-400 mt-0.5">
                      Paket: <span className="text-slate-200">{item.package_name}</span> (x{item.qty})
                    </p>
                    <p className="text-xs text-slate-300 mt-1 font-medium flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-cyan-300 text-[11px]">
                        {getEstimatedCompletion(item)}
                      </span>
                    </p>
                  </div>
                  <div>{getStatusBadge(item.status)}</div>
                </div>

                {/* Add-Ons info jika ada */}
                {Array.isArray(item.addons) && item.addons.length > 0 && (
                  <div className="text-xs text-slate-300 bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                    <span className="text-slate-400 font-semibold block text-[11px] mb-1">
                      Layanan Tambahan (Add-Ons):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.addons.map((a: any, idx: number) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-cyan-950/70 border border-cyan-500/30 text-[11px] text-cyan-300"
                        >
                          {a.name || a}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/5">
                  <div className="text-xs text-slate-400">
                    Total: <span className="font-bold text-cyan-400 font-mono text-sm">{item.needs_confirmation ? CONFIRM : rp(item.total)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setActiveInvoice(item)}
                      className="ghost text-xs px-3 py-1.5 text-slate-300 hover:text-white rounded-lg flex items-center gap-1.5"
                    >
                      <span>🧾 Tanda Terima</span>
                    </button>

                    {item.status === 'selesai' && item.final_file_link && !item.customer_received && item.receiptToken && (
                      <button
                        type="button"
                        onClick={() => confirmReceived(item)}
                        disabled={confirmingOrderId === item.id}
                        className="text-xs px-3.5 py-1.5 rounded-lg font-bold border border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/10 disabled:opacity-50"
                      >
                        {confirmingOrderId === item.id ? 'Menyimpan…' : '✓ Pesanan Sudah Diterima'}
                      </button>
                    )}
                    {item.customer_received && (
                      <span className="text-xs px-3 py-1.5 rounded-lg border border-emerald-400/30 text-emerald-300">
                        ✓ Sudah dikonfirmasi diterima
                      </span>
                    )}
                    {/* Tombol Unduh File Final jika pesanan selesai dan link tersedia */}
                    {item.status === 'selesai' && item.final_file_link && (
                      <button
                        type="button"
                        onClick={() => openDownloadCelebration(item)}
                        className="btn text-xs px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30 hover:bg-emerald-400"
                      >
                        <span>⬇️ Unduh File Video Final</span>
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {celebrationOrder && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 pointer-events-none" style={{ background: "radial-gradient(ellipse at 16% 8%, rgba(22,139,255,.24), transparent 38%), radial-gradient(ellipse at 86% 24%, rgba(0,174,255,.14), transparent 34%), radial-gradient(ellipse at 50% 105%, rgba(0,91,204,.20), transparent 42%), linear-gradient(180deg, rgba(5,7,13,.97) 0%, rgba(8,13,24,.985) 52%, rgba(5,7,13,.98) 100%)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)" }}>
          <div className="w-full max-w-2xl text-center pointer-events-auto celebration-stage">
            <div aria-hidden="true" className="celebration-orbit"><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="celebration-kicker">✨ SPECIAL DELIVERY ✨</div>
            <div className="relative isolate flex items-end justify-center gap-2 sm:gap-8" aria-label="Sonic biru dan Shadow hitam sedang melambaikan tangan"><div aria-hidden="true" className="absolute left-1/2 top-[48%] -z-10 h-44 w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/20 blur-3xl sm:h-64" />
              <svg viewBox="0 0 220 250" role="img" aria-label="Karakter landak biru sedang melambaikan tangan" className="w-40 sm:w-56 overflow-visible mascot-sonic">
                <defs>
                  <linearGradient id="blueFur" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#55d9ff"/><stop offset="1" stopColor="#0756d9"/></linearGradient>
                  <linearGradient id="shoeBlue" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ff514f"/><stop offset="1" stopColor="#a90025"/></linearGradient>
                </defs>
                <path d="M63 91 17 45 61 57 43 10 94 49 105 5 126 53 164 22 151 76 190 65 158 112Z" fill="#0756d9" stroke="#8beaff" strokeWidth="3" strokeLinejoin="round"/>
                <path d="M66 89 Q104 48 151 87 Q180 113 157 153 Q141 181 99 174 Q54 166 49 128 Q46 105 66 89Z" fill="url(#blueFur)" stroke="#073e9d" strokeWidth="4"/>
                <path d="M76 112 Q104 87 139 107 Q154 117 143 139 Q124 158 88 145 Q68 136 76 112Z" fill="#f6c99d"/>
                <ellipse cx="104" cy="106" rx="11" ry="18" fill="white"/><ellipse cx="132" cy="105" rx="10" ry="17" fill="white"/>
                <ellipse cx="108" cy="110" rx="5" ry="10" fill="#10213d"/><ellipse cx="134" cy="109" rx="5" ry="10" fill="#10213d"/>
                <path d="M91 148 Q112 161 137 145" fill="none" stroke="#54251d" strokeWidth="4" strokeLinecap="round"/>
                <ellipse cx="148" cy="128" rx="8" ry="6" fill="#172033"/>
                <path d="M88 169 Q105 157 129 170 L139 207 80 207Z" fill="#0877e8" stroke="#073e9d" strokeWidth="4"/>
                <path d="M85 185 Q52 187 43 213" fill="none" stroke="#0877e8" strokeWidth="13" strokeLinecap="round"/>
                <path d="M132 183 Q164 177 171 145" fill="none" stroke="#0877e8" strokeWidth="13" strokeLinecap="round"/>
                <g>
                  <animateTransform attributeName="transform" type="rotate" values="0 171 145;-28 171 145;8 171 145;-28 171 145;0 171 145" dur="1s" repeatCount="indefinite"/>
                  <path d="M164 148 Q157 130 168 117 Q176 108 184 116 L189 125 Q198 112 205 120 Q211 128 198 139 Q210 137 211 146 Q210 156 193 155 L180 158Z" fill="white" stroke="#c9e9ff" strokeWidth="3"/>
                </g>
                <path d="M83 204 Q64 202 57 218 L55 229 111 229 117 218 Q111 204 83 204Z" fill="url(#shoeBlue)" stroke="#7d0d28" strokeWidth="3"/>
                <path d="M121 204 Q143 202 151 218 L153 229 105 229 101 218 Q105 207 121 204Z" fill="url(#shoeBlue)" stroke="#7d0d28" strokeWidth="3"/>
                <path d="M57 218 H111 M105 218 H151" stroke="white" strokeWidth="6"/>
              </svg>
              <svg viewBox="0 0 220 250" role="img" aria-label="Karakter landak hitam dan merah sedang melambaikan tangan" className="w-40 sm:w-56 overflow-visible mascot-shadow">
                <defs>
                  <linearGradient id="shadowFur" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#59616d"/><stop offset=".55" stopColor="#171b25"/><stop offset="1" stopColor="#05070c"/></linearGradient>
                </defs>
                <path d="M61 91 18 43 63 57 47 9 97 49 108 5 129 53 168 21 153 76 193 66 158 113Z" fill="#10131b" stroke="#e52c42" strokeWidth="7" strokeLinejoin="round"/>
                <path d="M66 89 Q104 48 151 87 Q180 113 157 153 Q141 181 99 174 Q54 166 49 128 Q46 105 66 89Z" fill="url(#shadowFur)" stroke="#080a10" strokeWidth="4"/>
                <path d="M76 112 Q104 87 139 107 Q154 117 143 139 Q124 158 88 145 Q68 136 76 112Z" fill="#e9bd9b"/>
                <path d="M91 100 Q103 91 113 103 L109 120 92 118Z M121 102 Q133 92 144 104 L139 120 122 119Z" fill="white"/>
                <path d="M96 105 109 108 105 119 94 117Z M126 105 140 107 136 119 124 117Z" fill="#c90f31"/>
                <path d="M91 148 Q112 161 137 145" fill="none" stroke="#54251d" strokeWidth="4" strokeLinecap="round"/>
                <ellipse cx="148" cy="128" rx="8" ry="6" fill="#11151d"/>
                <path d="M88 169 Q105 157 129 170 L139 207 80 207Z" fill="#202632" stroke="#090c13" strokeWidth="4"/>
                <path d="M85 185 Q52 187 43 213" fill="none" stroke="#202632" strokeWidth="13" strokeLinecap="round"/>
                <path d="M132 183 Q164 177 171 145" fill="none" stroke="#202632" strokeWidth="13" strokeLinecap="round"/>
                <g>
                  <animateTransform attributeName="transform" type="rotate" values="0 171 145;-28 171 145;8 171 145;-28 171 145;0 171 145" dur="1s" begin=".2s" repeatCount="indefinite"/>
                  <path d="M164 148 Q157 130 168 117 Q176 108 184 116 L189 125 Q198 112 205 120 Q211 128 198 139 Q210 137 211 146 Q210 156 193 155 L180 158Z" fill="white" stroke="#c9cdd5" strokeWidth="3"/>
                </g>
                <path d="M83 204 Q64 202 57 218 L55 229 111 229 117 218 Q111 204 83 204Z" fill="#c8d0da" stroke="#080a10" strokeWidth="3"/>
                <path d="M121 204 Q143 202 151 218 L153 229 105 229 101 218 Q105 207 121 204Z" fill="#c8d0da" stroke="#080a10" strokeWidth="3"/>
                <path d="M57 218 H111 M105 218 H151" stroke="#e52c42" strokeWidth="6"/>
              </svg>
            </div>
            <div className="celebration-speech"><span className="text-xl">💬</span><span>Yeay! Pesananmu sudah sampai!</span></div>
            <p className="mt-3 text-xl sm:text-3xl font-black text-white drop-shadow-lg celebration-title">YEAY, {celebrationOrder.customer}! 💙</p>
            <p className="mt-1 text-sm sm:text-base font-semibold text-slate-200">Terima kasih sudah mempercayakan karyamu kepada PAIIZENN.</p>
            <div className="mt-4 flex justify-center gap-2">
              <a href={celebrationOrder.final_file_link.startsWith('http') ? celebrationOrder.final_file_link : `https://${celebrationOrder.final_file_link}`} target="_blank" rel="noreferrer" className="btn px-5 py-3 text-sm font-bold">⬇️ Lanjut unduh video final</a>
              <button type="button" onClick={() => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); setCelebrationOrder(null) }} className="ghost px-5 py-3 text-sm">Tutup</button>
            </div>
            <style jsx global>{`@keyframes sonic-roam { 0%,100% { transform: translate3d(0,0,0) rotate(-3deg) scale(1) } 18% { transform: translate3d(-13px,-22px,0) rotate(5deg) scale(1.04) } 36% { transform: translate3d(-4px,-4px,0) rotate(-2deg) scale(1) } 58% { transform: translate3d(8px,-19px,0) rotate(4deg) scale(1.035) } 78% { transform: translate3d(2px,-7px,0) rotate(-3deg) scale(1.01) } } @keyframes shadow-roam { 0%,100% { transform: translate3d(0,-3px,0) rotate(3deg) scale(1) } 20% { transform: translate3d(13px,-19px,0) rotate(-5deg) scale(1.04) } 42% { transform: translate3d(4px,-5px,0) rotate(2deg) scale(1) } 64% { transform: translate3d(-9px,-23px,0) rotate(-4deg) scale(1.04) } 82% { transform: translate3d(-2px,-7px,0) rotate(3deg) scale(1.01) } } @keyframes stage-in { from { opacity:0; transform:translateY(24px) scale(.94) } to { opacity:1; transform:translateY(0) scale(1) } } @keyframes orbit-float { 0%,100% { transform:translateY(0) rotate(0deg); opacity:.45 } 50% { transform:translateY(-22px) rotate(18deg); opacity:1 } } @keyframes speech-pop { 0% { opacity:0; transform:translateY(12px) scale(.8) } 75% { transform:translateY(-3px) scale(1.04) } 100% { opacity:1; transform:translateY(0) scale(1) } } .celebration-stage { position:relative; isolation:isolate; animation:stage-in .7s cubic-bezier(.2,.8,.2,1) both; } .celebration-kicker { display:inline-block; margin:0 auto 12px; padding:7px 15px; border:1px solid rgba(72,190,255,.4); border-radius:999px; background:rgba(3,35,76,.55); color:#8edcff; font-size:10px; font-weight:900; letter-spacing:.22em; box-shadow:0 0 28px rgba(0,132,255,.18); } .celebration-orbit { position:absolute; inset:8% 2% 20%; z-index:-1; pointer-events:none; } .celebration-orbit i { position:absolute; width:8px; height:8px; border-radius:2px; background:#67d8ff; box-shadow:0 0 18px #168bff; animation:orbit-float 2.5s ease-in-out infinite; } .celebration-orbit i:nth-child(1){left:8%;top:22%}.celebration-orbit i:nth-child(2){left:23%;top:5%;animation-delay:-.6s}.celebration-orbit i:nth-child(3){left:48%;top:0;animation-delay:-1.1s}.celebration-orbit i:nth-child(4){right:18%;top:8%;animation-delay:-.4s}.celebration-orbit i:nth-child(5){right:5%;top:35%;animation-delay:-1.4s}.celebration-orbit i:nth-child(6){left:13%;bottom:14%;animation-delay:-.9s}.celebration-orbit i:nth-child(7){right:28%;bottom:5%;animation-delay:-1.7s}.celebration-orbit i:nth-child(8){right:8%;bottom:18%;animation-delay:-.2s} .celebration-speech { display:flex; align-items:center; justify-content:center; gap:9px; width:max-content; max-width:92%; margin:8px auto 0; padding:10px 17px; border:1px solid rgba(112,208,255,.5); border-radius:16px; background:linear-gradient(135deg,rgba(9,89,170,.88),rgba(8,31,70,.94)); color:white; font-size:13px; font-weight:800; box-shadow:0 10px 35px rgba(0,102,255,.22); animation:speech-pop .65s .2s both; } .celebration-title { text-shadow:0 0 28px rgba(22,139,255,.45); } .mascot-sonic { animation:sonic-roam 3.2s ease-in-out infinite; transform-origin:50% 85%; filter:drop-shadow(0 12px 24px rgba(0,126,255,.32)); } .mascot-shadow { animation:shadow-roam 3.6s ease-in-out infinite; transform-origin:50% 85%; filter:drop-shadow(0 12px 24px rgba(255,30,65,.2)); } @media (prefers-reduced-motion: reduce) { .mascot-sonic,.mascot-shadow,.celebration-stage,.celebration-orbit i,.celebration-speech { animation:none; } }`}</style>
          </div>
        </div>
      )}

      {/* Modal Tanda Terima dari Lacak Pesanan */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#070d24] border border-cyan-500/40 rounded-3xl p-6 shadow-2xl text-slate-200 text-xs space-y-4 print:p-0 print:border-none print:bg-white print:text-black">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center font-bold text-white text-sm">
                  P
                </div>
                <div>
                  <h4 className="font-extrabold text-white text-sm tracking-wider">PAIIZENN</h4>
                  <p className="text-[10px] text-slate-400">Jasa Edit Kreatif &amp; Visual</p>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-cyan-400 text-xs block">
                  #{activeInvoice.id.slice(0, 8).toUpperCase()}
                </span>
                <span className="text-[10px] text-slate-400">
                  {new Date(activeInvoice.created_at).toLocaleDateString('id-ID')}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Pelanggan:</span>
                <span className="font-bold text-white">{activeInvoice.customer}</span>
              </div>
              {activeInvoice.customer_phone && (
                <div className="flex justify-between">
                  <span className="text-slate-400">No. WhatsApp:</span>
                  <span className="font-mono text-cyan-300">{activeInvoice.customer_phone}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Status Pesanan:</span>
                <span className="font-semibold text-cyan-300 capitalize">{activeInvoice.status}</span>
              </div>
            </div>

            <div className="border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-slate-400 font-semibold">
                  <tr>
                    <th className="p-2.5">Item / Layanan</th>
                    <th className="p-2.5 text-right">Rincian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <tr>
                    <td className="p-2.5">
                      <div className="font-bold text-white">{activeInvoice.package_name}</div>
                      <div className="text-slate-400 text-[11px]">{activeInvoice.qty}x video</div>
                    </td>
                    <td className="p-2.5 text-right font-mono font-bold text-white">
                      {activeInvoice.needs_confirmation ? CONFIRM : rp(activeInvoice.total)}
                    </td>
                  </tr>
                  {activeInvoice.addons && activeInvoice.addons.length > 0 && (
                    <tr>
                      <td colSpan={2} className="p-2.5 text-[11px] text-cyan-300 bg-white/[0.01]">
                        Add-Ons: {activeInvoice.addons.map((a: any) => a.name || a).join(', ')}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-white/[0.03] font-bold text-sm">
                    <td className="p-2.5 text-white">TOTAL BIAYA</td>
                    <td className="p-2.5 text-right font-mono text-cyan-400">
                      {activeInvoice.needs_confirmation ? CONFIRM : rp(activeInvoice.total)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-2 pt-2 print:hidden">
              <button
                onClick={() => window.print()}
                className="btn flex-1 py-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
              >
                <span>🖨️ Cetak / Simpan PDF</span>
              </button>
              <button
                onClick={() => setActiveInvoice(null)}
                className="ghost px-4 py-2.5 text-xs text-slate-400 hover:text-white rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
