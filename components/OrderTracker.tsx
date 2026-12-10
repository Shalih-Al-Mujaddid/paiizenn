'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { rp, CONFIRM } from '@/lib/db'

type Order = {
  id: string
  customer: string
  package_name: string
  qty: number
  status: string
  created_at: string
  total: number
  needs_confirmation?: boolean
  addons?: Array<any>
  payment_status?: 'belum_bayar' | 'menunggu_verifikasi' | 'lunas' | 'ditolak'
  downloadToken?: string
}

export default function OrderTracker() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<Order[] | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [activeInvoice, setActiveInvoice] = useState<Order | null>(null)
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null)
  const [qrisImage, setQrisImage] = useState('')
  const [adminWhatsapp, setAdminWhatsapp] = useState('')
  const [copiedPaymentTotal, setCopiedPaymentTotal] = useState(false)
  const [downloadingOrderId, setDownloadingOrderId] = useState('')
  const [downloadError, setDownloadError] = useState('')
  const [thankYouVideo, setThankYouVideo] = useState('')
  const [pendingDownloadUrl, setPendingDownloadUrl] = useState('')

  const hasResults = results !== null

  // Perbarui status otomatis setiap 5 detik setelah pelanggan melakukan pencarian.
  useEffect(() => {
    const name = query.trim()
    if (!hasResults || name.length < 2) return

    let active = true
    const refresh = async () => {
      try {
        const response = await fetch(`/api/orders/track?q=${encodeURIComponent(name)}&t=${Date.now()}`, {
          method: 'GET',
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        })
        if (!response.ok) return
        const data = await response.json()
        if (!active) return
        const latestOrders = Array.isArray(data.orders) ? data.orders as Order[] : []
        const uniqueOrders: Order[] = Array.from(
          new Map<string, Order>(latestOrders.map((order): [string, Order] => [order.id, order])).values()
        )
        setResults(uniqueOrders)
        setQrisImage(typeof data.qrisImage === 'string' ? data.qrisImage : '')
      setAdminWhatsapp(typeof data.whatsapp === 'string' ? data.whatsapp : '')
        setAdminWhatsapp(typeof data.whatsapp === 'string' ? data.whatsapp : '')
      } catch {
        // Pertahankan data terakhir jika jaringan sedang bermasalah.
      }
    }

    const timer = window.setInterval(refresh, 5000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [query, hasResults])

  // Tutup tampilan QRIS otomatis ketika polling mendeteksi admin sudah mengonfirmasi lunas.
  useEffect(() => {
    if (!paymentOrder) return
    const latestOrder = results?.find((order) => order.id === paymentOrder.id)
    if (latestOrder?.payment_status === 'lunas') {
      setPaymentOrder(null)
    }
  }, [results, paymentOrder])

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

      // Deduplicasi hanya berdasarkan ID database. Jangan gabungkan pesanan
      // berbeda berdasarkan nama/paket/waktu atau mempertahankan status lama.
      const searchedOrders: Order[] = Array.isArray(data.orders) ? data.orders as Order[] : []
      const uniqueOrders: Order[] = Array.from(
        new Map<string, Order>(searchedOrders.map((order): [string, Order] => [order.id, order])).values()
      )
      setResults(uniqueOrders)
      setQrisImage(typeof data.qrisImage === 'string' ? data.qrisImage : '')
      setAdminWhatsapp(typeof data.whatsapp === 'string' ? data.whatsapp : '')
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Terjadi kesalahan saat melacak pesanan.')
    } finally {
      setLoading(false)
    }
  }


  async function downloadOrder(order: Order) {
    if (!order.downloadToken) {
      setDownloadError('Sesi unduhan belum siap. Silakan muat ulang status pesanan.')
      return
    }
    setDownloadingOrderId(order.id)
    setDownloadError('')
    try {
      const response = await fetch('/api/orders/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ orderId: order.id, downloadToken: order.downloadToken }),
      })
      const data = await response.json()
      if (!response.ok || !data.url) throw new Error(data.error || 'Unduhan belum dapat dibuka.')
      setPendingDownloadUrl(data.url)
      setThankYouVideo('/videos/gemini_generated_video_66fd882b.mp4')
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : 'Gagal membuka hasil pesanan.')
    } finally {
      setDownloadingOrderId('')
    }
  }

  async function saveQrisImage() {
    if (!qrisImage) return
    try {
      const response = await fetch(qrisImage)
      if (!response.ok) throw new Error('Gagal mengunduh QRIS')
      const blob = await response.blob()
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      const extension = blob.type === 'image/jpeg' ? 'jpg' : (blob.type.split('/')[1] || 'png')
      link.download = `PAIIZENN-QRIS.${extension}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch {
      window.open(qrisImage, '_blank', 'noopener,noreferrer')
    }
  }

  async function copyPaymentTotal() {
    if (!paymentOrder || paymentOrder.needs_confirmation) return
    try {
      await navigator.clipboard.writeText(String(paymentOrder.total))
      setCopiedPaymentTotal(true)
      window.setTimeout(() => setCopiedPaymentTotal(false), 1800)
    } catch {
      const field = document.createElement('textarea')
      field.value = String(paymentOrder.total)
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      document.execCommand('copy')
      field.remove()
      setCopiedPaymentTotal(true)
      window.setTimeout(() => setCopiedPaymentTotal(false), 1800)
    }
  }

  function openWhatsappPayment() {
    if (!paymentOrder || !adminWhatsapp) return
    const phone = adminWhatsapp.replace(/\D/g, '')
    const totalText = paymentOrder.needs_confirmation ? 'Menunggu konfirmasi nominal dari admin' : rp(paymentOrder.total)
    const message = [
      'Halo Admin PAIIZENN, saya ingin mengirim bukti pembayaran.',
      '',
      `Nama pemesan: ${paymentOrder.customer}`,
      `Total tagihan: ${totalText}`,
      `ID pesanan: ${paymentOrder.id}`,
      '',
      'Berikut saya lampirkan bukti transfernya. Terima kasih.'
    ].join('\n')
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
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

                {order.status === 'selesai' && (
                  <div className="relative mt-4 overflow-hidden rounded-2xl border border-sky-300/25 bg-blue-950/40 p-3 sm:p-4">
                    <span className="text-[10px] font-black uppercase tracking-widest text-sky-300">Your edit is ready</span>
                    <p className="mt-1 text-sm font-extrabold text-white sm:text-base">Hasil editmu sudah selesai!</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {order.payment_status === 'lunas' ? 'Pembayaran terverifikasi. Hasil edit siap diunduh.' :
                       order.payment_status === 'ditolak' ? 'Bukti pembayaran ditolak. Silakan hubungi admin.' :
                       order.payment_status === 'menunggu_verifikasi' ? 'Bukti pembayaran sedang diperiksa admin.' :
                       'Selesaikan pembayaran terlebih dahulu untuk membuka unduhan.'}
                    </p>
                  </div>
                )}

                <div className="relative mt-4 flex flex-col gap-3 border-t border-white/[.08] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={() => setActiveInvoice(order)} className="self-start text-xs font-semibold text-slate-400 hover:text-white">🧾 Lihat tanda terima</button>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {order.status === 'selesai' && order.payment_status !== 'lunas' && (
                      <button type="button" onClick={() => setPaymentOrder(order)} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-blue-500/20">
                        💳 Lihat QR &amp; bayar <span aria-hidden="true">↗</span>
                      </button>
                    )}
                    {order.status === 'selesai' && order.payment_status === 'lunas' && (
                      <button type="button" onClick={() => downloadOrder(order)} disabled={downloadingOrderId === order.id} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-emerald-500/20 disabled:opacity-50">
                        {downloadingOrderId === order.id ? 'Menyiapkan…' : '⬇ Unduh hasil'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {thankYouVideo && pendingDownloadUrl && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030817]/95 p-4 backdrop-blur-md">
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-sky-400/30 bg-[#08152b] p-4 text-center shadow-2xl shadow-sky-950/50 sm:p-6">
            <p className="mb-3 text-xs font-black tracking-[.25em] text-sky-300">PAIIZENN</p>
            <h3 className="mb-4 text-xl font-black text-white sm:text-2xl">Terima kasih sudah memesan! 💙</h3>
            <video
              className="mx-auto max-h-[58vh] w-full rounded-2xl bg-black object-contain"
              src={thankYouVideo}
              autoPlay
              playsInline
              controls
              onEnded={() => window.location.assign(pendingDownloadUrl)}
            />
            <p className="mt-3 text-xs text-slate-400">Hasil editmu sedang disiapkan. Unduhan akan terbuka setelah video selesai.</p>
            <button
              type="button"
              onClick={() => window.location.assign(pendingDownloadUrl)}
              className="mt-4 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-5 py-3 text-sm font-black text-slate-950"
            >
              Lanjut unduh hasil edit
            </button>
          </div>
        </div>
      )}

      {downloadError && <div role="alert" className="fixed bottom-4 left-4 right-4 z-[90] mx-auto max-w-xl rounded-xl border border-rose-400/30 bg-rose-950/95 p-3 text-sm text-rose-200 shadow-xl">{downloadError}<button type="button" onClick={() => setDownloadError('')} className="ml-3 font-bold underline">Tutup</button></div>}

      {paymentOrder && (
        <div className="fixed inset-0 z-[75] overflow-y-auto bg-[#050b18] text-white">
          <div className="min-h-[100dvh] flex flex-col justify-between p-4 md:items-center md:justify-center md:p-8">
            <header className="flex items-center justify-between">
              <button type="button" onClick={() => setPaymentOrder(null)} className="inline-flex items-center gap-2 rounded-full py-2 pr-3 text-sm font-semibold text-slate-300 hover:text-white"><span aria-hidden="true">←</span>Kembali</button>
              <span className="rounded-full border border-cyan-400/20 bg-cyan-400/[.07] px-3 py-1 text-[10px] font-black tracking-[.2em] text-cyan-200">QRIS PAIIZENN</span>
            </header>
            <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-4 py-3 md:grid md:grid-cols-2 md:items-center md:gap-10 md:py-8">
              <section className="flex min-w-0 flex-col items-center text-center">
                <p className="mb-3 text-sm text-slate-400">Pindai kode untuk membayar pesananmu.</p>
                {qrisImage ? <img src={qrisImage} alt="QRIS pembayaran PAIIZENN" className="mx-auto w-[215px] max-h-[34dvh] rounded-2xl object-contain shadow-xl md:w-[280px] md:max-h-[42dvh]" /> : <div className="flex min-h-48 w-[215px] items-center justify-center text-sm text-slate-400">QRIS belum tersedia. Silakan hubungi admin PAIIZENN.</div>}
              </section>
              <section className="min-w-0">
                <div className="hidden md:block">
                  <span className="text-[10px] font-black tracking-[.2em] text-cyan-300">PEMBAYARAN PAIIZENN</span>
                  <h3 className="mt-2 text-2xl font-black sm:text-3xl">Selesaikan Pembayaran</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">Periksa detail pesanan dan pastikan nominal transfer sesuai tagihan.</p>
                  <p className="mt-5 text-sm font-bold text-white">{paymentOrder.customer} · {paymentOrder.package_name} · {paymentOrder.qty} item</p>
                </div>
                <div className="flex items-center justify-between gap-2 border-y border-slate-800/80 py-3 md:mt-5 md:py-5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Total Pembayaran</p>
                    <p className="mt-1 text-2xl font-black text-cyan-400 md:text-4xl">{paymentOrder.needs_confirmation ? CONFIRM : rp(paymentOrder.total)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button type="button" onClick={saveQrisImage} disabled={!qrisImage} className="inline-flex rounded-lg border border-cyan-400/25 bg-cyan-400/[.08] px-2.5 py-2 text-[11px] font-bold text-cyan-200 disabled:opacity-40">Simpan QR</button>
                    <button type="button" onClick={copyPaymentTotal} disabled={paymentOrder.needs_confirmation} className="rounded-lg border border-cyan-400/25 bg-cyan-400/[.08] px-3 py-2 text-[11px] font-bold text-cyan-200 disabled:opacity-40">{copiedPaymentTotal ? '✓ Tersalin' : 'Salin'}</button>
                  </div>
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-400">Pembayaran belum diverifikasi otomatis. Hasil unduhan akan dibuka setelah admin mengonfirmasi pembayaranmu.</p>
                <button type="button" onClick={openWhatsappPayment} disabled={!adminWhatsapp} className="mt-4 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/30 disabled:opacity-50 md:mt-6 md:px-5 md:py-4">💬 Kirim Bukti Transfer ke WA</button>
              </section>
            </main>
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
