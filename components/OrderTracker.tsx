'use client'

import { useState, type FormEvent } from 'react'
import { rp, CONFIRM } from '@/lib/db'

type Order = {
  id: string
  customer: string
  customer_phone?: string
  package_name: string
  qty: number
  status: string
  created_at: string
  total: number
  needs_confirmation?: boolean
  addons?: Array<any>
  final_file_link?: string
  customer_received?: boolean
  receiptToken?: string | null
}

export default function OrderTracker() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<Order[] | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [activeInvoice, setActiveInvoice] = useState<Order | null>(null)
  const [celebrationOrder, setCelebrationOrder] = useState<Order | null>(null)
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null)
  const [qrisImage, setQrisImage] = useState('')
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null)

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = query.trim()
    if (name.length < 2) {
      setErrorMsg('Masukkan minimal 2 karakter nama pemesan.')
      return
    }

    setLoading(true)
    setErrorMsg('')
    setResults(null)
    try {
      const response = await fetch(`/api/orders/track?q=${encodeURIComponent(name)}`, {
        method: 'GET',
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Gagal mencari data pesanan.')

      // Hindari kartu ganda jika respons lama/duplikat pernah tersimpan di cache.
      const freshOrders: Order[] = Array.isArray(data.orders) ? (data.orders as Order[]) : []
      // Gabungkan kiriman ganda akibat double-submit: nomor WA, paket,
      // jumlah, total sama dan dibuat dalam rentang 15 detik.
      const statusRank: Record<string, number> = {
        baru: 1,
        diproses: 2,
        selesai: 3,
        dibatalkan: 4,
      }
      const uniqueOrders: Order[] = freshOrders.reduce((acc: Order[], order) => {
        const phone = (order.customer_phone || '').replace(/\\D/g, '')
        const createdAt = new Date(order.created_at).getTime()
        const duplicateIndex = acc.findIndex((existing) => {
          const existingPhone = (existing.customer_phone || '').replace(/\\D/g, '')
          const existingAt = new Date(existing.created_at).getTime()
          const sameIdentity = phone && existingPhone
            ? phone === existingPhone
            : existing.customer.trim().toLowerCase() === order.customer.trim().toLowerCase()
          return sameIdentity &&
            existing.package_name === order.package_name &&
            existing.qty === order.qty &&
            existing.total === order.total &&
            Math.abs(createdAt - existingAt) <= 15_000
        })
        if (duplicateIndex === -1) {
          acc.push(order)
        } else {
          const existing = acc[duplicateIndex]
          const orderRank = statusRank[order.status] || 0
          const existingRank = statusRank[existing.status] || 0
          if (
            orderRank > existingRank ||
            (orderRank === existingRank && !!order.final_file_link && !existing.final_file_link)
          ) {
            acc[duplicateIndex] = order
          }
        }
        return acc
      }, [])
      setResults(uniqueOrders)
      setQrisImage(typeof data.qrisImage === 'string' ? data.qrisImage : '')
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Terjadi kesalahan saat melacak pesanan.')
    } finally {
      setLoading(false)
    }
  }

  function openDownloadCelebration(order: Order) {
    setCelebrationOrder(order)
  }

  async function confirmReceived(order: Order) {
    if (!order.receiptToken || confirmingOrderId) return
    setConfirmingOrderId(order.id)
    setErrorMsg('')
    try {
      const response = await fetch('/api/orders/received', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: order.id, token: order.receiptToken }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Gagal mengonfirmasi penerimaan.')
      setResults((current) =>
        (current || []).map((item) =>
          item.id === order.id ? { ...item, customer_received: true, receiptToken: null } : item
        )
      )
      openDownloadCelebration({ ...order, customer_received: true, receiptToken: null })
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Terjadi kesalahan saat mengonfirmasi pesanan.')
    } finally {
      setConfirmingOrderId(null)
    }
  }

  function getEstimatedCompletion(order: Order) {
    if (order.status === 'selesai') return 'Telah selesai ✓'
    if (order.status === 'dibatalkan') return 'Pesanan dibatalkan'
    const created = new Date(order.created_at)
    const express = Array.isArray(order.addons) && order.addons.some((addon) =>
      addon?.id === 'express_rush' ||
      (typeof addon?.name === 'string' && addon.name.toLowerCase().includes('kilat'))
    )
    if (express) {
      const estimated = new Date(created.getTime() + 12 * 60 * 60 * 1000)
      return `⚡ Kilat: estimasi ${estimated.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}, pukul ${estimated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
    }
    const first = new Date(created.getTime() + 24 * 60 * 60 * 1000)
    const second = new Date(created.getTime() + 48 * 60 * 60 * 1000)
    return `⏱️ Estimasi 24–48 jam (${first.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}–${second.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })})`
  }

  function getStatusBadge(status: string) {
    const styles: Record<string, string> = {
      baru: 'border-blue-500/30 bg-blue-500/20 text-blue-300',
      diproses: 'border-amber-500/30 bg-amber-500/20 text-amber-300',
      selesai: 'border-emerald-500/30 bg-emerald-500/20 text-emerald-300',
      dibatalkan: 'border-rose-500/30 bg-rose-500/20 text-rose-300',
    }
    const labels: Record<string, string> = {
      baru: '⏳ Pesanan diterima',
      diproses: '⚙️ Sedang dikerjakan',
      selesai: '✅ Selesai',
      dibatalkan: '❌ Dibatalkan',
    }
    return (
      <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${styles[status] || 'border-slate-500/30 bg-slate-500/20 text-slate-300'}`}>
        {labels[status] || status}
      </span>
    )
  }

  function getDownloadUrl(link: string) {
    return link.startsWith('http://') || link.startsWith('https://') ? link : `https://${link}`
  }

  return (
    <section className="glass-panel mx-auto max-w-3xl rounded-2xl border border-white/10 p-5 shadow-xl sm:p-8">
      <header className="mb-6 text-center">
        <span className="rounded-full border border-cyan-500/30 bg-cyan-950/60 px-3 py-1 text-xs font-bold uppercase tracking-widest text-cyan-400">
          Status Real-Time
        </span>
        <h3 className="mt-3 text-2xl font-bold text-white">Lacak Status Pesanan Anda</h3>
        <p className="mt-1 text-sm text-slate-400">Cari pesanan menggunakan nama yang didaftarkan saat pemesanan.</p>
      </header>

      <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          className="inp min-w-0 flex-1"
          placeholder="Ketik nama Anda"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="btn w-full whitespace-nowrap px-6 sm:w-auto" disabled={loading} type="submit">
          {loading ? 'Mencari…' : '🔍 Cek Status'}
        </button>
      </form>

      {errorMsg && (
        <p role="alert" className="mt-4 rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
          {errorMsg}
        </p>
      )}

      {results !== null && (
        <div className="mt-6 space-y-4">
          {results.length === 0 ? (
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6 text-center text-sm text-slate-400">
              Tidak ditemukan pesanan dengan nama &quot;{query}&quot;. Pastikan nama sesuai dengan formulir.
            </div>
          ) : (
            results.map((order) => (
              <article key={order.id} className="group relative overflow-hidden rounded-[26px] border border-sky-400/20 bg-[linear-gradient(145deg,rgba(12,32,59,.96),rgba(5,12,25,.98))] p-4 shadow-xl sm:p-5">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-blue-500/10 blur-3xl" />
                <div className="relative flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-sky-300/20 bg-sky-400/10 px-2 py-1 text-[10px] font-black tracking-widest text-sky-200">PAIIZENN ORDER</span>
                      <span className="text-[11px] text-slate-500">{new Date(order.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <h4 className="truncate text-lg font-extrabold text-white sm:text-xl">{order.customer}</h4>
                    <p className="mt-1 text-sm text-slate-300">{order.package_name} <span className="text-slate-500">·</span> {order.qty} item</p>
                  </div>
                  <div className="shrink-0">{getStatusBadge(order.status)}</div>
                </div>

                <div className="relative mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-white/[.07] bg-black/20 p-3 sm:gap-4 sm:p-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Total pesanan</p>
                    <p className="mt-1 text-base font-black text-sky-300 sm:text-lg">{order.needs_confirmation ? CONFIRM : rp(order.total)}</p>
                  </div>
                  <div className="border-l border-white/10 pl-3 sm:pl-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Estimasi</p>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-200">{getEstimatedCompletion(order)}</p>
                  </div>
                </div>

                {order.status !== 'dibatalkan' && (
                  <div className="relative mt-5 grid grid-cols-3 gap-1">
                    {[
                      { label: 'Diterima', active: true },
                      { label: 'Dikerjakan', active: order.status === 'diproses' || order.status === 'selesai' },
                      { label: 'Siap diambil', active: order.status === 'selesai' },
                    ].map((step, index) => (
                      <div key={step.label} className="relative text-center">
                        <div className={`mx-auto mb-2 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-black ${step.active ? 'border-sky-300 bg-sky-400 text-slate-950' : 'border-white/15 bg-white/[.04] text-slate-600'}`}>
                          {step.active ? '✓' : index + 1}
                        </div>
                        <p className={`text-[10px] font-bold sm:text-xs ${step.active ? 'text-sky-200' : 'text-slate-600'}`}>{step.label}</p>
                        {index < 2 && <span className={`absolute left-[calc(50%+17px)] top-3.5 h-px w-[calc(100%-34px)] ${step.active && index === 0 && order.status !== 'baru' ? 'bg-sky-400/70' : index === 1 && order.status === 'selesai' ? 'bg-sky-400/70' : 'bg-white/10'}`} />}
                      </div>
                    ))}
                  </div>
                )}

                {Array.isArray(order.addons) && order.addons.length > 0 && (
                  <div className="relative mt-4 rounded-xl border border-white/[.07] bg-white/[.025] p-3">
                    <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-500">Layanan tambahan</p>
                    <div className="flex flex-wrap gap-1.5">
                      {order.addons.map((addon, index) => (
                        <span key={index} className="rounded-lg border border-sky-400/20 bg-sky-400/[.08] px-2.5 py-1 text-[11px] font-semibold text-sky-200">
                          {addon?.name || addon}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {order.status === 'selesai' && order.final_file_link && (
                  <div className="relative mt-4 flex items-center gap-3 overflow-hidden rounded-2xl border border-sky-300/25 bg-blue-950/40 p-3 sm:p-4">
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-sky-300">Your edit is ready</span>
                      <p className="mt-1 text-sm font-extrabold text-white sm:text-base">Sonic siap mengantarkan hasil editmu!</p>
                      <p className="mt-1 text-[11px] text-slate-400">Unduh hasil editmu, lalu konfirmasi jika file sudah kamu terima.</p>
                    </div>
                    <img src="/sonic-blue-fullbody.svg" alt="Sonic biru full-body" className="h-32 w-24 shrink-0 object-contain sm:h-36 sm:w-28" />
                  </div>
                )}

                <div className="relative mt-4 flex flex-col gap-3 border-t border-white/[.08] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={() => setActiveInvoice(order)} className="self-start text-xs font-semibold text-slate-400 hover:text-white">🧾 Lihat tanda terima</button>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {order.status === 'selesai' && order.final_file_link && !order.customer_received && order.receiptToken && (
                      <button type="button" onClick={() => confirmReceived(order)} disabled={confirmingOrderId === order.id} className="rounded-xl border border-sky-300/25 bg-sky-400/[.08] px-3.5 py-2.5 text-xs font-bold text-sky-100 disabled:opacity-50">
                        {confirmingOrderId === order.id ? 'Menyimpan…' : '✓ Pesanan Sudah Diterima'}
                      </button>
                    )}
                    {order.customer_received && <><span className="rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-3 py-2.5 text-xs font-semibold text-emerald-300">✓ Sudah diterima</span><button type="button" onClick={() => setCelebrationOrder(order)} className="rounded-xl border border-sky-300/25 bg-sky-400/[.08] px-3.5 py-2.5 text-xs font-bold text-sky-100">▶ Putar ucapan</button></>}
                    {order.status === 'selesai' && order.final_file_link && (
                      <button
                        type="button"
                        onClick={() => setPaymentOrder(order)}
                        className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-blue-500/20"
                      >
                        💳 Lihat QR &amp; bayar <span aria-hidden="true">↗</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {paymentOrder && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-[#05070d]/[.97] p-4 backdrop-blur-xl">
          <div className="w-full max-w-md rounded-3xl border border-cyan-400/25 bg-[#071329] p-5 text-center shadow-2xl shadow-cyan-950/40 sm:p-6">
            <span className="inline-flex rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[10px] font-black tracking-[.2em] text-cyan-200">PEMBAYARAN PAIIZENN</span>
            <h3 className="mt-3 text-xl font-black text-white">Selesaikan pembayaranmu</h3>
            <p className="mt-1 text-sm text-slate-400">Scan QRIS di bawah menggunakan aplikasi pembayaran yang mendukung QRIS.</p>
            <div className="mt-5 rounded-2xl border border-white/10 bg-white p-3">
              {qrisImage ? (
                <img src={qrisImage} alt="QRIS pembayaran PAIIZENN" className="mx-auto max-h-[320px] w-full max-w-[320px] object-contain" />
              ) : (
                <div className="flex min-h-56 items-center justify-center rounded-xl bg-slate-100 px-5 text-sm font-semibold text-slate-600">QRIS belum tersedia. Silakan hubungi admin PAIIZENN.</div>
              )}
            </div>
            <div className="mt-4 rounded-xl border border-cyan-400/15 bg-cyan-400/[.06] p-3 text-left">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">Total pembayaran</span>
                <strong className="text-lg font-black text-cyan-200">{paymentOrder.needs_confirmation ? CONFIRM : rp(paymentOrder.total)}</strong>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">Pastikan nominal pembayaran sesuai tagihan. QRIS ini hanya menampilkan tujuan pembayaran; status uang masuk belum diverifikasi otomatis. Unduhan hasil akan dibuka setelah pembayaran dikonfirmasi.</p>
            </div>
            <button type="button" onClick={() => setPaymentOrder(null)} className="mt-5 w-full rounded-xl border border-white/10 bg-white/[.06] px-4 py-3 text-sm font-bold text-white hover:bg-white/10">Tutup</button>
          </div>
        </div>
      )}

      {celebrationOrder && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#05070d]/[.97] p-4 backdrop-blur-xl">
          <div className="relative w-full max-w-2xl py-6 text-center">
            <span className="inline-block rounded-full border border-sky-400/40 bg-blue-950/70 px-4 py-2 text-[10px] font-black tracking-[.22em] text-sky-200">✨ SPECIAL DELIVERY ✨</span>
            <div className="mt-5 overflow-hidden rounded-2xl border border-sky-300/25 bg-black shadow-2xl shadow-blue-500/20">
              <video
                key={celebrationOrder.id}
                className="aspect-video w-full bg-black object-contain"
                src="/videos/gemini_generated_video_66fd882b.mp4"
                loop
                autoPlay
                playsInline
                preload="metadata"
                aria-label="Video ucapan terima kasih Sonic dan Shadow, diputar berulang"
              />
            </div>
            <h3 className="mt-4 text-2xl font-black text-white sm:text-3xl">YEAY, {celebrationOrder.customer}! 💙</h3>
            <p className="mt-2 text-sm font-semibold text-slate-200 sm:text-base">Terima kasih sudah mempercayakan karyamu kepada PAIIZENN.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <a href={getDownloadUrl(celebrationOrder.final_file_link || '')} target="_blank" rel="noreferrer" className="btn px-5 py-3 text-sm font-bold">⬇️ Unduh hasil edit</a>
              <button type="button" onClick={() => { window.speechSynthesis?.cancel(); setCelebrationOrder(null) }} className="ghost px-5 py-3 text-sm">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {activeInvoice && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-cyan-500/40 bg-[#070d24] p-6 text-xs text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h4 className="text-sm font-extrabold tracking-wider text-white">PAIIZENN</h4>
                <p className="text-[10px] text-slate-400">Jasa Edit Kreatif &amp; Visual</p>
              </div>
              <div className="text-right">
                <span className="block font-mono text-xs font-bold text-cyan-400">#{activeInvoice.id.slice(0, 8).toUpperCase()}</span>
                <span className="text-[10px] text-slate-400">{new Date(activeInvoice.created_at).toLocaleDateString('id-ID')}</span>
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-white/5 bg-white/[0.02] p-3">
              <div className="flex justify-between gap-3"><span className="text-slate-400">Pelanggan</span><strong className="text-right text-white">{activeInvoice.customer}</strong></div>
              {activeInvoice.customer_phone && <div className="flex justify-between gap-3"><span className="text-slate-400">No. WhatsApp</span><span className="font-mono text-cyan-300">{activeInvoice.customer_phone}</span></div>}
              <div className="flex justify-between gap-3"><span className="text-slate-400">Status</span><span className="font-semibold capitalize text-cyan-300">{activeInvoice.status}</span></div>
            </div>
            <div className="overflow-hidden rounded-xl border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-slate-400"><tr><th className="p-2.5">Item / Layanan</th><th className="p-2.5 text-right">Rincian</th></tr></thead>
                <tbody className="divide-y divide-white/5">
                  <tr>
                    <td className="p-2.5"><strong className="text-white">{activeInvoice.package_name}</strong><div className="text-[11px] text-slate-400">{activeInvoice.qty}x item</div></td>
                    <td className="p-2.5 text-right font-mono font-bold text-white">{activeInvoice.needs_confirmation ? CONFIRM : rp(activeInvoice.total)}</td>
                  </tr>
                  {Array.isArray(activeInvoice.addons) && activeInvoice.addons.length > 0 && (
                    <tr><td colSpan={2} className="bg-white/[0.01] p-2.5 text-[11px] text-cyan-300">Add-ons: {activeInvoice.addons.map((addon) => addon?.name || addon).join(', ')}</td></tr>
                  )}
                  <tr className="bg-white/[0.03] text-sm font-bold"><td className="p-2.5 text-white">TOTAL BIAYA</td><td className="p-2.5 text-right font-mono text-cyan-400">{activeInvoice.needs_confirmation ? CONFIRM : rp(activeInvoice.total)}</td></tr>
                </tbody>
              </table>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => window.print()} className="btn flex-1 rounded-xl py-2.5 text-xs font-bold">🖨️ Cetak / Simpan PDF</button>
              <button type="button" onClick={() => setActiveInvoice(null)} className="ghost rounded-xl px-4 py-2.5 text-xs text-slate-400">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
