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
                      <a
                        href={item.final_file_link.startsWith('http') ? item.final_file_link : `https://${item.final_file_link}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn text-xs px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30 hover:bg-emerald-400"
                      >
                        <span>⬇️ Unduh File Video Final</span>
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {celebrationOrder && (
        <div className="fixed inset-0 z-[70] bg-[#020817]/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-xl overflow-hidden rounded-[2rem] border border-cyan-400/30 bg-gradient-to-br from-[#071a3c] via-[#081127] to-[#030712] p-6 sm:p-8 text-center shadow-[0_0_90px_rgba(0,153,255,0.22)]">
            <div className="absolute -top-24 -left-16 h-56 w-56 rounded-full bg-blue-500/15 blur-3xl" />
            <div className="absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="relative z-10">
              <span className="inline-flex rounded-full border border-cyan-300/30 bg-cyan-950/70 px-4 py-1.5 text-[10px] font-black tracking-[.25em] text-cyan-200">PAIIZENN • THANK YOU</span>
              <h3 className="mt-4 text-2xl sm:text-3xl font-black text-white">YEAY! HASIL EDITANMU SIAP! 💙</h3>
              <p className="mt-2 text-sm text-slate-300">Yeay, {celebrationOrder.customer}! Video finalmu sudah siap diunduh. Terima kasih sudah memilih PAIIZENN!</p>
              <div className="relative mx-auto mt-3 flex h-56 max-w-sm items-center justify-center">
                <div className="absolute h-40 w-64 rounded-full bg-blue-500/20 blur-2xl" />
                <img src="/sonic-blue-mascot.svg" alt="Maskot Sonic biru PAIIZENN" className="mascot-thanks mascot-thanks-blue relative z-10 w-44 sm:w-52 drop-shadow-[0_0_24px_rgba(0,153,255,.45)]" />
                <img src="/sonic-shadow-mascot.svg" alt="Maskot Shadow hitam PAIIZENN" className="mascot-thanks mascot-thanks-shadow relative z-10 -ml-10 w-40 sm:w-48 drop-shadow-[0_0_24px_rgba(0,100,255,.35)]" />
              </div>
              <p className="text-sm font-semibold text-cyan-100">Klik tombol di bawah untuk melanjutkan unduhan video finalmu! ⚡</p>
              <div className="mt-5 flex flex-col sm:flex-row justify-center gap-2">
                <a href={celebrationOrder.final_file_link.startsWith('http') ? celebrationOrder.final_file_link : `https://${celebrationOrder.final_file_link}`} target="_blank" rel="noreferrer" className="btn px-5 py-3 text-sm font-bold">⬇️ Lanjut unduh video final</a>
                <button type="button" onClick={() => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); setCelebrationOrder(null) }} className="ghost px-5 py-3 text-sm">Nanti saja</button>
              </div>
            </div>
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
