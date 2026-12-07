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
              <article
                key={item.id}
                className="group relative overflow-hidden rounded-[26px] border border-sky-400/20 bg-[linear-gradient(145deg,rgba(12,32,59,.96),rgba(5,12,25,.98))] p-4 shadow-[0_18px_55px_rgba(0,0,0,.24)] transition duration-300 hover:-translate-y-0.5 hover:border-sky-300/40 sm:p-5"
              >
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-blue-500/10 blur-3xl transition group-hover:bg-blue-400/20" />
                <div className="relative flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="rounded-lg border border-sky-300/20 bg-sky-400/10 px-2 py-1 text-[10px] font-black tracking-[.18em] text-sky-200">PAIIZENN ORDER</span>
                      <span className="text-[11px] text-slate-500">{new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <h4 className="truncate text-lg font-extrabold tracking-tight text-white sm:text-xl">{item.customer}</h4>
                    <p className="mt-1 text-sm text-slate-300">{item.package_name} <span className="text-slate-500">·</span> {item.qty} item</p>
                  </div>
                  <div className="shrink-0">{getStatusBadge(item.status)}</div>
                </div>

                <div className="relative mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/[.07] bg-black/20 p-3 sm:gap-4 sm:p-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-500">Total pesanan</p>
                    <p className="mt-1 text-base font-black text-sky-300 sm:text-lg">{item.needs_confirmation ? CONFIRM : rp(item.total)}</p>
                  </div>
                  <div className="border-l border-white/10 pl-3 sm:pl-4">
                    <p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-500">Estimasi</p>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-200">{getEstimatedCompletion(item)}</p>
                  </div>
                </div>

                {item.status !== 'dibatalkan' && (
                  <div className="relative mt-5 grid grid-cols-3 gap-1">
                    {[
                      { label: 'Diterima', active: true },
                      { label: 'Dikerjakan', active: item.status === 'diproses' || item.status === 'selesai' },
                      { label: 'Siap diambil', active: item.status === 'selesai' },
                    ].map((step, index) => (
                      <div key={step.label} className="relative text-center">
                        <div className={`mx-auto mb-2 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-black ${step.active ? 'border-sky-300 bg-sky-400 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,.28)]' : 'border-white/15 bg-white/[.04] text-slate-600'}`}>
                          {step.active ? '✓' : index + 1}
                        </div>
                        <p className={`text-[10px] font-bold sm:text-xs ${step.active ? 'text-sky-200' : 'text-slate-600'}`}>{step.label}</p>
                        {index < 2 && <span className={`absolute left-[calc(50%+17px)] top-3.5 h-px w-[calc(100%-34px)] ${(index === 0 && (item.status === 'diproses' || item.status === 'selesai')) || (index === 1 && item.status === 'selesai') ? 'bg-sky-400/70' : 'bg-white/10'}`} />}
                      </div>
                    ))}
                  </div>
                )}

                {Array.isArray(item.addons) && item.addons.length > 0 && (
                  <div className="relative mt-4 rounded-xl border border-white/[.07] bg-white/[.025] p-3">
                    <p className="mb-2 text-[10px] font-black uppercase tracking-[.14em] text-slate-500">Layanan tambahan</p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.addons.map((a: any, idx: number) => (
                        <span key={idx} className="rounded-lg border border-sky-400/20 bg-sky-400/[.08] px-2.5 py-1 text-[11px] font-semibold text-sky-200">{a.name || a}</span>
                      ))}
                    </div>
                  </div>
                )}

                {item.status === 'selesai' && item.final_file_link && (
                  <div className="relative mt-4 flex items-center gap-3 overflow-hidden rounded-2xl border border-sky-300/25 bg-[linear-gradient(105deg,rgba(8,75,145,.28),rgba(8,19,39,.8))] p-3 sm:p-4">
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-black uppercase tracking-[.16em] text-sky-300">Your edit is ready</span>
                      <p className="mt-1 text-sm font-extrabold text-white sm:text-base">Sonic siap mengantarkan hasil editmu!</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">Klik tombol ambil pesanan untuk melihat ucapan terima kasih dari Sonic.</p>
                    </div>
                    <img src="/sonic-blue-mascot.svg" alt="Sonic biru" className="h-24 w-20 shrink-0 object-contain drop-shadow-[0_8px_18px_rgba(0,132,255,.38)] transition duration-300 group-hover:-translate-y-1 sm:h-28 sm:w-24" />
                  </div>
                )}

                <div className="relative mt-4 flex flex-col gap-3 border-t border-white/[.08] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={() => setActiveInvoice(item)} className="self-start text-xs font-semibold text-slate-400 transition hover:text-white">🧾 Lihat tanda terima</button>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {item.status === 'selesai' && item.final_file_link && !item.customer_received && item.receiptToken && (
                      <button type="button" onClick={() => confirmReceived(item)} disabled={confirmingOrderId === item.id} className="rounded-xl border border-sky-300/25 bg-sky-400/[.08] px-3.5 py-2.5 text-xs font-bold text-sky-100 transition hover:bg-sky-400/15 disabled:opacity-50">
                        {confirmingOrderId === item.id ? 'Menyimpan…' : '✓ Konfirmasi diterima'}
                      </button>
                    )}
                    {item.customer_received && <span className="rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-3 py-2.5 text-xs font-semibold text-emerald-300">✓ Sudah diterima</span>}
                    {item.status === 'selesai' && item.final_file_link && (
                      <button type="button" onClick={() => openDownloadCelebration(item)} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-blue-500/20 transition hover:-translate-y-0.5 hover:shadow-blue-500/35">
                        <span>💙 Ambil pesanan</span><span aria-hidden="true">↗</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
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
            <div className="relative mx-auto flex h-64 w-full max-w-lg items-center justify-center sm:h-80">
              <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/25 blur-3xl sm:h-72 sm:w-72" />
              <div aria-hidden="true" className="absolute inset-x-10 bottom-5 h-8 rounded-full bg-blue-500/20 blur-2xl" />
              <img src="/sonic-shadow-mascot.svg" alt="Shadow ikut merayakan pesanan" className="mascot-thanks-shadow absolute left-[5%] top-10 h-44 w-40 object-contain opacity-90 drop-shadow-[0_12px_28px_rgba(0,90,255,.28)] sm:left-[8%] sm:h-60 sm:w-56" />
              <img src="/sonic-blue-mascot.svg" alt="Sonic biru mengucapkan terima kasih" className="mascot-thanks-blue relative z-10 h-64 w-64 object-contain drop-shadow-[0_18px_35px_rgba(0,132,255,.42)] sm:h-80 sm:w-80" />
              <span aria-hidden="true" className="absolute right-[7%] top-7 text-3xl animate-bounce sm:right-[13%] sm:text-4xl">✨</span>
              <span aria-hidden="true" className="absolute bottom-10 right-[15%] text-2xl animate-pulse">💙</span>
            </div>
            <div className="celebration-speech"><span className="text-xl">💬</span><span>Yeay! Pesananmu sudah sampai!</span></div>
            <p className="mt-3 text-xl sm:text-3xl font-black text-white drop-shadow-lg celebration-title">YEAY, {celebrationOrder.customer}! 💙</p>
            <p className="mt-1 text-sm sm:text-base font-semibold text-slate-200">Terima kasih sudah mempercayakan karyamu kepada PAIIZENN.</p>
            <div className="mt-4 flex justify-center gap-2">
              <a href={celebrationOrder.final_file_link.startsWith('http') ? celebrationOrder.final_file_link : `https://${celebrationOrder.final_file_link}`} target="_blank" rel="noreferrer" className="btn px-5 py-3 text-sm font-bold">⬇️ Lanjut unduh video final</a>
              <button type="button" onClick={() => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); setCelebrationOrder(null) }} className="ghost px-5 py-3 text-sm">Tutup</button>
            </div>
            <style jsx global>{`@keyframes sonic-roam { 0%,100% { transform: translate3d(0,0,0) rotate(-3deg) scale(1) } 18% { transform: translate3d(-13px,-22px,0) rotate(5deg) scale(1.04) } 36% { transform: translate3d(-4px,-4px,0) rotate(-2deg) scale(1) } 58% { transform: translate3d(8px,-19px,0) rotate(4deg) scale(1.035) } 78% { transform: translate3d(2px,-7px,0) rotate(-3deg) scale(1.01) } } @keyframes shadow-roam { 0%,100% { transform: translate3d(0,-3px,0) rotate(3deg) scale(1) } 20% { transform: translate3d(13px,-19px,0) rotate(-5deg) scale(1.04) } 42% { transform: translate3d(4px,-5px,0) rotate(2deg) scale(1) } 64% { transform: translate3d(-9px,-23px,0) rotate(-4deg) scale(1.04) } 82% { transform: translate3d(-2px,-7px,0) rotate(3deg) scale(1.01) } } @keyframes stage-in { from { opacity:0; transform:translateY(24px) scale(.94) } to { opacity:1; transform:translateY(0) scale(1) } } @keyframes orbit-float { 0%,100% { transform:translateY(0) rotate(0deg); opacity:.45 } 50% { transform:translateY(-22px) rotate(18deg); opacity:1 } } @keyframes speech-pop { 0% { opacity:0; transform:translateY(12px) scale(.8) } 75% { transform:translateY(-3px) scale(1.04) } 100% { opacity:1; transform:translateY(0) scale(1) } } .celebration-stage { position:relative; isolation:isolate; animation:stage-in .7s cubic-bezier(.2,.8,.2,1) both; } .celebration-kicker { display:inline-block; margin:0 auto 12px; padding:7px 15px; border:1px solid rgba(72,190,255,.4); border-radius:999px; background:rgba(3,35,76,.55); color:#8edcff; font-size:10px; font-weight:900; letter-spacing:.22em; box-shadow:0 0 28px rgba(0,132,255,.18); } .celebration-orbit { position:absolute; inset:8% 2% 20%; z-index:-1; pointer-events:none; } .celebration-orbit i { position:absolute; width:8px; height:8px; border-radius:2px; background:#67d8ff; box-shadow:0 0 18px #168bff; animation:orbit-float 2.5s ease-in-out infinite; } .celebration-orbit i:nth-child(1){left:8%;top:22%}.celebration-orbit i:nth-child(2){left:23%;top:5%;animation-delay:-.6s}.celebration-orbit i:nth-child(3){left:48%;top:0;animation-delay:-1.1s}.celebration-orbit i:nth-child(4){right:18%;top:8%;animation-delay:-.4s}.celebration-orbit i:nth-child(5){right:5%;top:35%;animation-delay:-1.4s}.celebration-orbit i:nth-child(6){left:13%;bottom:14%;animation-delay:-.9s}.celebration-orbit i:nth-child(7){right:28%;bottom:5%;animation-delay:-1.7s}.celebration-orbit i:nth-child(8){right:8%;bottom:18%;animation-delay:-.2s} .celebration-speech { display:flex; align-items:center; justify-content:center; gap:9px; width:max-content; max-width:92%; margin:8px auto 0; padding:10px 17px; border:1px solid rgba(112,208,255,.5); border-radius:16px; background:linear-gradient(135deg,rgba(9,89,170,.88),rgba(8,31,70,.94)); color:white; font-size:13px; font-weight:800; box-shadow:0 10px 35px rgba(0,102,255,.22); animation:speech-pop .65s .2s both; } .celebration-title { text-shadow:0 0 28px rgba(22,139,255,.45); } .celebration-stage { max-width:680px; padding:10px 4px; } .mascot-sonic { animation:sonic-roam 3.2s ease-in-out infinite; transform-origin:50% 85%; filter:drop-shadow(0 12px 24px rgba(0,126,255,.32)); } .mascot-shadow { animation:shadow-roam 3.6s ease-in-out infinite; transform-origin:50% 85%; filter:drop-shadow(0 12px 24px rgba(255,30,65,.2)); } @media (prefers-reduced-motion: reduce) { .mascot-sonic,.mascot-shadow,.celebration-stage,.celebration-orbit i,.celebration-speech { animation:none; } }`}</style>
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
