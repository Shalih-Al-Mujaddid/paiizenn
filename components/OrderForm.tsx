'use client'

import { useState, useEffect, useRef } from 'react'
import { rp, CONFIRM } from '@/lib/db'

export interface AddOnItem {
  id: string
  name: string
  desc: string
  price: number
  icon: string
}

export const AVAILABLE_ADDONS: AddOnItem[] = [
  {
    id: 'express_rush',
    name: 'Pengerjaan Kilat Express (<12 Jam)',
    desc: 'Prioritas antrean teratas, video siap tayang dalam hitungan jam',
    price: 5000,
    icon: '⚡',
  },
  {
    id: 'custom_thumbnail',
    name: 'Desain Cover / Thumbnail CTR Tinggi',
    desc: 'Thumbnail YouTube / Cover Reels menarik & memikat penonton',
    price: 3000,
    icon: '🎨',
  },
  {
    id: 'project_source',
    name: 'Sertakan File Mentahan Project (.prproj / CapCut)',
    desc: 'Dapatkan file editable master untuk arsip jangka panjang Anda',
    price: 5000,
    icon: '📂',
  },
  {
    id: 'unlimited_revisions',
    name: 'Paket Revisi Tanpa Batas (Unlimited Revisions)',
    desc: 'Bebas revisi minor berkali-kali hingga video benar-benar memuaskan',
    price: 3000,
    icon: '🔄',
  },
]

export default function OrderForm({
  packages,
  cta,
  bankBca,
  bankDana,
  qrisNote,
}: {
  packages: any[]
  cta: string
  bankBca?: string
  bankDana?: string
  qrisNote?: string
}) {
  const [f, setF] = useState({
    customer: '',
    customerPhone: '',
    packageId: packages[0]?.id || '',
    qty: 1,
    link: '',
    notes: '',
  })
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([])
  const [step, setStep] = useState(1)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [highlighted, setHighlighted] = useState(false)
  const [paymentProofUrl, setPaymentProofUrl] = useState('')
  const [uploadingProof, setUploadingProof] = useState(false)
  const [proofPreview, setProofPreview] = useState<string | null>(null)

  const [orderSuccess, setOrderSuccess] = useState<{
    url: string
    orderId: string
    customer: string
    customerPhone: string
    packageName: string
    total: number | null
    qty: number
    addons: AddOnItem[]
    paymentProof?: string
    createdAt: string
  } | null>(null)

  const [showInvoiceModal, setShowInvoiceModal] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Tangkap event pemilihan paket dari kartu paket di atas
  useEffect(() => {
    const handleSelectPackage = (e: any) => {
      if (e.detail) {
        setF((prev) => ({ ...prev, packageId: e.detail }))
        setHighlighted(true)
        setTimeout(() => setHighlighted(false), 1500)
      }
    }
    window.addEventListener('select-package', handleSelectPackage)
    const selectedFromUrl = new URLSearchParams(window.location.search).get('paket')
    if (selectedFromUrl && packages.some((item) => item.id === selectedFromUrl)) {
      setF((prev) => ({ ...prev, packageId: selectedFromUrl }))
    }
    return () => window.removeEventListener('select-package', handleSelectPackage)
  }, [packages])

  const activePackageId = f.packageId || packages[0]?.id || ''
  const p = packages.find((x) => x.id === activePackageId) || packages[0]

  const selectedAddons = AVAILABLE_ADDONS.filter((a) => selectedAddonIds.includes(a.id))
  const addonsTotal = selectedAddons.reduce((sum, item) => sum + item.price, 0)
  const baseTotal = p && p.price != null ? p.price * (Number(f.qty) || 1) : null
  const total = baseTotal != null ? baseTotal + addonsTotal : null

  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })

  const updateQty = (delta: number) => {
    const newQty = Math.max(1, Math.min(100, (Number(f.qty) || 1) + delta))
    setF({ ...f, qty: newQty })
  }

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  // Upload Bukti Transfer ke Supabase Storage
  async function handleFileUpload(file: File) {
    if (!file) return
    setUploadingProof(true)
    setErr('')

    const localUrl = URL.createObjectURL(file)
    setProofPreview(localUrl)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah bukti transfer.')

      setPaymentProofUrl(data.url)
    } catch (uploadError: any) {
      setErr(uploadError.message || 'Gagal mengunggah file bukti transfer.')
      setProofPreview(null)
      setPaymentProofUrl('')
    } finally {
      setUploadingProof(false)
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      handleFileUpload(file)
    }
  }

  function removeProof() {
    setProofPreview(null)
    setPaymentProofUrl('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  async function go(e: React.FormEvent) {
    e.preventDefault()
    setErr('')

    const selectedPkgId = f.packageId || packages[0]?.id
    if (!selectedPkgId) {
      setErr('Silakan pilih salah satu paket terlebih dahulu.')
      return
    }

    if (uploadingProof) {
      setErr('Mohon tunggu hingga proses unggah bukti transfer selesai.')
      return
    }

    setBusy(true)

    try {
      const r = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...f,
          packageId: selectedPkgId,
          qty: Number(f.qty),
          addons: selectedAddons,
          paymentProof: paymentProofUrl || null,
        }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Gagal menyimpan pesanan')

      if (d.url) {
        const orderCode = 'PZ-' + Math.floor(100000 + Math.random() * 900000)
        setOrderSuccess({
          url: d.url,
          orderId: orderCode,
          customer: f.customer,
          customerPhone: f.customerPhone,
          packageName: p?.name || 'Paket Layanan',
          total,
          qty: Number(f.qty) || 1,
          addons: selectedAddons,
          paymentProof: paymentProofUrl,
          createdAt: new Date().toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short',
          }),
        })
      }
    } catch (x: any) {
      setErr(x.message || 'Terjadi kendala saat menghubungkan ke server')
    } finally {
      setBusy(false)
    }
  }

  if (!packages.length) {
    return (
      <div className="glass-panel p-8 text-center rounded-2xl border border-white/10 max-w-xl mx-auto">
        <p className="text-slate-400">Belum ada paket aktif yang dapat dipesan saat ini.</p>
      </div>
    )
  }

  return (
    <div
      className={`glass-panel rounded-3xl p-6 sm:p-10 max-w-2xl mx-auto border transition-all duration-300 shadow-2xl relative ${
        highlighted
          ? 'border-cyan-400 ring-2 ring-cyan-400/50 shadow-cyan-500/20'
          : 'border-white/10'
      }`}
    >
      <form onSubmit={go} className="grid gap-5">
        <div className="border-b border-white/10 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h3 className="text-xl sm:text-2xl font-bold text-white">Formulir Pemesanan</h3>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              ⚡ Konfirmasi Cepat
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Isi data utama saja. Detail pembayaran bisa dilengkapi setelah admin mengonfirmasi pesanan.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400"><span>Langkah {step} dari 3</span><span>{step === 1 ? 'Data pemesan' : step === 2 ? 'Detail pesanan' : 'Ringkasan & kirim'}</span></div>
          <div className="grid grid-cols-3 gap-2" aria-label="Progres formulir">
            {[1, 2, 3].map((n) => <div key={n} className={'h-1.5 rounded-full transition-colors ' + (n <= step ? 'bg-cyan-400' : 'bg-white/10')} />)}
          </div>
        </div>

        {err && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-sm flex items-center gap-2"
          >
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{err}</span>
          </div>
        )}

        {step === 1 && <div className="grid gap-5">
        {/* Input Nama & Nomor WhatsApp */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="grid gap-1.5 text-sm font-medium text-slate-300">
            <span>
              Nama Lengkap <span className="text-rose-400">*</span>
            </span>
            <input
              className="inp"
              required
              maxLength={100}
              autoComplete="name"
              placeholder="Contoh: Reza Pratama"
              value={f.customer}
              onChange={set('customer')}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-300">
            <div className="flex items-center justify-between">
              <span>Nomor WhatsApp Aktif <span className="text-rose-400">*</span></span>
              <span className="text-xs text-cyan-400">Wajib</span>
            </div>
            <input
              className="inp"
              type="tel"
              autoComplete="tel"
              required
              inputMode="tel"
              maxLength={20}
              pattern="[0-9+()\\- ]{8,20}"
              title="Masukkan nomor WhatsApp yang aktif"
              placeholder="08xxxxxxxxxx"
              value={f.customerPhone}
              onChange={set('customerPhone')}
            />
          </label>
        </div>

        {/* Pilihan Paket */}
        <label className="grid gap-1.5 text-sm font-medium text-slate-300">
          <span>
            Pilihan Paket Layanan <span className="text-rose-400">*</span>
          </span>
          <select
            className="inp"
            value={activePackageId}
            onChange={set('packageId')}
          >
            {packages.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} ({x.category}) — {x.price == null ? CONFIRM : rp(x.price)}
              </option>
            ))}
          </select>
        </label>

        {/* Jumlah Video dengan Stepper Button */}
        <div className="grid gap-1.5 text-sm font-medium text-slate-300">
          <span>
            Jumlah Video / Item <span className="text-rose-400">*</span>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="ghost w-12 h-11 text-lg font-bold rounded-xl flex items-center justify-center border-white/15"
              onClick={() => updateQty(-1)}
              disabled={Number(f.qty) <= 1}
            >
              -
            </button>
            <input
              className="inp text-center font-bold text-lg"
              type="number"
              min={1}
              max={100}
              required
              value={f.qty}
              onChange={set('qty')}
            />
            <button
              type="button"
              className="ghost w-12 h-11 text-lg font-bold rounded-xl flex items-center justify-center border-white/15"
              onClick={() => updateQty(1)}
              disabled={Number(f.qty) >= 100}
            >
              +
            </button>
          </div>
        </div>

        </div>}

        {step === 2 && <div className="grid gap-5">
        {/* SECTION LAYANAN TAMBAHAN (ADD-ONS UPSELLING) */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <span>🚀 Layanan Tambahan (Add-Ons)</span>
              <span className="text-[11px] font-normal text-slate-400">(Opsional)</span>
            </span>
            <span className="text-[10px] text-cyan-300 bg-cyan-950/70 px-2 py-0.5 rounded-full border border-cyan-500/30">
              Upgrade Hasil
            </span>
          </div>
          <p className="text-xs text-slate-400 mb-3">
            Tingkatkan kualitas karya Anda dengan opsi tambahan di bawah:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {AVAILABLE_ADDONS.map((addon) => {
              const isChecked = selectedAddonIds.includes(addon.id)
              return (
                <div
                  key={addon.id}
                  onClick={() => toggleAddon(addon.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                    isChecked
                      ? 'border-cyan-400 bg-cyan-950/40 shadow-sm shadow-cyan-500/20'
                      : 'border-white/10 bg-panel/60 hover:border-white/20'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border text-xs font-bold transition-colors ${
                      isChecked
                        ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                        : 'border-white/20 bg-white/5'
                    }`}
                  >
                    {isChecked ? '✓' : ''}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-white truncate">
                        {addon.icon} {addon.name}
                      </span>
                      <span className="text-xs font-bold text-cyan-400 whitespace-nowrap">
                        +{rp(addon.price)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug line-clamp-2">
                      {addon.desc}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Link File Mentahan / Referensi */}
        <label className="grid gap-1.5 text-sm font-medium text-slate-300">
          <div className="flex items-center justify-between">
            <span>Link Bahan / Mentahan / Referensi</span>
            <span className="text-xs text-slate-400">(Opsional)</span>
          </div>
          <input
            className="inp"
            type="url"
            placeholder="https://drive.google.com/... atau Dropbox"
            value={f.link}
            onChange={set('link')}
          />
          <span className="text-[11px] text-slate-500">
            Akses link cloud disarankan disetel ke &quot;Siapa saja yang memiliki link&quot;.
          </span>
        </label>

        {/* Catatan Khusus */}
        <label className="grid gap-1.5 text-sm font-medium text-slate-300">
          <div className="flex items-center justify-between">
            <span>Catatan / Instruksi Pengeditan</span>
            <span className="text-xs text-slate-400">(Opsional)</span>
          </div>
          <textarea
            className="inp"
            rows={3}
            maxLength={1000}
            placeholder="Contoh: Beat-sync jedag-jedug, subtitle warna kuning animasi, dan sound effects transisi dramatis."
            value={f.notes}
            onChange={set('notes')}
          />
        </label>

        </div>}

        {step === 3 && <div className="grid gap-5">
        {/* Pembayaran dibuat opsional agar customer dapat mengirim pesanan lebih dulu. */}
        <details className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
          <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-sm font-bold text-white">
            <span>💳 Info pembayaran & unggah bukti <span className="text-xs font-normal text-slate-400">(opsional)</span></span>
            <span className="text-cyan-300 text-xs">Buka +</span>
          </summary>
          <p className="text-xs text-slate-400 mt-2 mb-4">Kamu bisa kirim pesanan dulu dan menyelesaikan pembayaran setelah admin mengonfirmasi detailnya.</p>
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <span>💳 Bukti Pembayaran / Transfer</span>
              <span className="text-[11px] font-normal text-slate-400">(Opsional)</span>
            </span>
            <span className="text-[10px] text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-500/30">
              BCA / QRIS / E-Wallet
            </span>
          </div>

          {/* Info Rekening Dinamis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-panel/70 p-3.5 rounded-xl border border-white/5">
            <div>
              <span className="text-slate-400 block text-[11px]">Transfer Bank BCA:</span>
              <span className="font-mono font-bold text-white">
                {bankBca || '1234-5678-90 a.n PAIIZENN Creative'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">QRIS / E-Wallet (DANA/GoPay):</span>
              <span className="font-mono font-bold text-emerald-400">
                {bankDana || '0882-4231-1963 a.n PAIIZENN'}
              </span>
            </div>
          </div>
          {qrisNote && (
            <p className="text-[11px] text-slate-400 italic bg-white/[0.02] p-2 rounded-lg border border-white/5">
              💡 {qrisNote}
            </p>
          )}

          {/* Tempat Upload Bukti Transfer */}
          <div>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*,application/pdf"
              className="hidden"
              onChange={handleFileChange}
            />

            {!proofPreview ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-white/15 hover:border-cyan-400/50 rounded-2xl p-6 text-center cursor-pointer transition-all hover:bg-white/[0.02] group"
              >
                <div className="w-12 h-12 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-cyan-300 flex items-center justify-center mx-auto mb-2 text-xl group-hover:scale-110 transition-transform">
                  🧾
                </div>
                <p className="text-xs font-semibold text-white group-hover:text-cyan-300 transition-colors">
                  Klik untuk unggah Bukti Transfer / Screenshot m-Banking
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Mendukung format JPG, PNG, WebP (Maks. 5MB)
                </p>
              </div>
            ) : (
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-cyan-950/30 border border-cyan-500/40">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-black/60 border border-white/10 shrink-0 flex items-center justify-center">
                    {proofPreview.startsWith('blob:') ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={proofPreview} alt="Bukti Transfer" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg">📄</span>
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">Bukti Transfer Terpilih</span>
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                      {uploadingProof ? (
                        <span className="text-amber-400 animate-pulse">⏳ Sedang mengunggah…</span>
                      ) : (
                        <span>✓ Siap dikirim ke database</span>
                      )}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={removeProof}
                  className="ghost text-xs text-rose-300 hover:border-rose-400 px-3 py-1.5 rounded-lg"
                >
                  Hapus
                </button>
              </div>
            )}
          </div>
          </div>
        </details>

        {/* Live Summary Card */}
        <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/40 to-indigo-950/40 p-4 sm:p-5 mt-2 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm text-slate-300 border-b border-white/10 pb-2">
            <span>Paket Layanan:</span>
            <span className="font-semibold text-white text-left sm:text-right break-words">
              {p?.name} × {f.qty || 1}
            </span>
          </div>

          {selectedAddons.length > 0 && (
            <div className="border-b border-white/10 pb-2 text-xs space-y-1">
              <span className="text-slate-400 block font-medium">Add-Ons Terpilih:</span>
              {selectedAddons.map((ad) => (
                <div key={ad.id} className="flex justify-between text-cyan-300">
                  <span>• {ad.name}</span>
                  <span className="font-mono">+{rp(ad.price)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
            <div>
              <span className="text-sm font-medium text-slate-300 block">Total Pembayaran:</span>
              <span className="text-xs text-slate-400">Garansi revisi 2x & hasil berkualitas</span>
            </div>
            <span className="text-xl sm:text-2xl font-black text-cyan-400 self-start sm:self-auto">
              {total == null ? CONFIRM : rp(total)}
            </span>
          </div>
        </div>

        <button className="btn w-full text-base py-3.5 rounded-xl mt-2 font-bold shadow-lg" disabled={busy || uploadingProof}>
          {busy ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-5 w-5 text-slate-900" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Menyimpan Pesanan…
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
              </svg>
              {cta || 'Kirim Pesanan via WhatsApp'}
            </span>
          )}
        </button>
        </div>}

        <div className="flex items-center gap-3 pt-1">
          {step > 1 && <button type="button" className="ghost flex-1 py-3 rounded-xl" onClick={() => { setErr(''); setStep((v) => v - 1) }}>← Kembali</button>}
          {step < 3 && <button type="button" className="btn flex-1 py-3 rounded-xl font-bold" onClick={() => {
            setErr('')
            if (step === 1 && (!f.customer.trim() || !f.customerPhone.trim())) { setErr('Nama dan nomor WhatsApp wajib diisi dulu.'); return }
            if (step === 1 && f.customerPhone.replace(/[^0-9]/g, '').length < 9) { setErr('Periksa kembali nomor WhatsApp kamu.'); return }
            if (step === 1 && !activePackageId) { setErr('Pilih paket layanan terlebih dahulu.'); return }
            setStep((v) => v + 1)
          }}>Lanjut →</button>}
        </div>
      </form>

      {/* Modal Sukses Order */}
      {orderSuccess && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-400/40 shadow-2xl text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 text-3xl flex items-center justify-center mx-auto mb-4 border border-emerald-500/40">
              ✓
            </div>
            <h3 className="text-2xl font-black text-white">Pesanan Disimpan!</h3>
            <p className="text-xs text-slate-300 mt-2">
              Halo <span className="font-bold text-white">{orderSuccess.customer}</span>, pesanan Anda dengan kode <span className="font-mono text-cyan-400 font-bold">{orderSuccess.orderId}</span> telah tercatat.
            </p>

            <div className="my-5 p-4 rounded-2xl bg-white/[0.04] border border-white/10 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Paket:</span>
                <span className="font-bold text-white">{orderSuccess.packageName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Jumlah:</span>
                <span className="font-bold text-white">{orderSuccess.qty}x item</span>
              </div>
              {orderSuccess.addons.length > 0 && (
                <div className="border-t border-white/5 pt-1.5 text-cyan-300">
                  <span className="text-slate-400 block mb-0.5">Add-Ons:</span>
                  {orderSuccess.addons.map((a) => (
                    <div key={a.id} className="flex justify-between">
                      <span>• {a.name}</span>
                      <span>+{rp(a.price)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold">
                <span className="text-slate-300">Total:</span>
                <span className="text-cyan-400">
                  {orderSuccess.total == null ? CONFIRM : rp(orderSuccess.total)}
                </span>
              </div>
              {orderSuccess.paymentProof && (
                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-emerald-400 font-semibold">
                  <span>Bukti Transfer:</span>
                  <span>Telah Terlampir ✓</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <a
                href={orderSuccess.url}
                target="_blank"
                rel="noreferrer"
                className="btn w-full py-3 text-sm font-bold rounded-xl shadow-lg shadow-cyan-500/30"
              >
                💬 Buka WhatsApp Admin Sekarang
              </a>
              <button
                onClick={() => setShowInvoiceModal(true)}
                className="ghost w-full py-2.5 text-xs text-cyan-300 hover:text-white border-cyan-500/30 flex items-center justify-center gap-2 font-medium"
              >
                <span>🧾 Lihat &amp; Cetak Tanda Terima (Invoice)</span>
              </button>
              <button
                onClick={() => setOrderSuccess(null)}
                className="ghost w-full py-2 text-xs text-slate-400 hover:text-white"
              >
                Tutup Jendela Ini
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL INVOICE / TANDA TERIMA RESMI DIGITAL */}
      {showInvoiceModal && orderSuccess && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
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
                  {orderSuccess.orderId}
                </span>
                <span className="text-[10px] text-slate-400">{orderSuccess.createdAt}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Pemesan:</span>
                <span className="font-bold text-white">{orderSuccess.customer}</span>
              </div>
              {orderSuccess.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-400">WhatsApp:</span>
                  <span className="font-mono text-cyan-300">{orderSuccess.customerPhone}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Status Pembayaran:</span>
                <span className="text-emerald-400 font-semibold">
                  {orderSuccess.paymentProof ? 'Bukti TF Dilampirkan' : 'Menunggu Konfirmasi'}
                </span>
              </div>
            </div>

            <div className="border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-slate-400 font-semibold">
                  <tr>
                    <th className="p-2.5">Item / Layanan</th>
                    <th className="p-2.5 text-right">Biaya</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <tr>
                    <td className="p-2.5">
                      <div className="font-bold text-white">{orderSuccess.packageName}</div>
                      <div className="text-slate-400 text-[11px]">{orderSuccess.qty}x video</div>
                    </td>
                    <td className="p-2.5 text-right font-mono font-bold text-white">
                      {baseTotal == null ? CONFIRM : rp(baseTotal)}
                    </td>
                  </tr>
                  {orderSuccess.addons.map((a) => (
                    <tr key={a.id}>
                      <td className="p-2.5 text-slate-300">
                        {a.icon} {a.name}
                      </td>
                      <td className="p-2.5 text-right font-mono text-cyan-300">
                        +{rp(a.price)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-white/[0.03] font-bold text-sm">
                    <td className="p-2.5 text-white">TOTAL AKHIR</td>
                    <td className="p-2.5 text-right font-mono text-cyan-400">
                      {orderSuccess.total == null ? CONFIRM : rp(orderSuccess.total)}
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
                onClick={() => setShowInvoiceModal(false)}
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
