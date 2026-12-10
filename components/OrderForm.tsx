'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { anon, rp, CONFIRM } from '@/lib/db'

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
    name: 'Prioritas Antrean',
    desc: 'Masuk antrean prioritas; estimasi pengerjaan dikonfirmasi admin.',
    price: 5000,
    icon: '⚡',
  },
  {
    id: 'custom_thumbnail',
    name: 'Desain Cover / Thumbnail',
    desc: 'Thumbnail YouTube / Cover Reels menarik & memikat penonton',
    price: 3000,
    icon: '🎨',
  },
  {
    id: 'project_source',
    name: 'File Mentahan Project',
    desc: 'Dapatkan file editable master untuk arsip jangka panjang Anda',
    price: 5000,
    icon: '📂',
  },
  {
    id: 'unlimited_revisions',
    name: '1 Sesi Revisi Tambahan',
    desc: 'Tambahan satu kali revisi di luar revisi yang termasuk dalam paket.',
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
  packagesError,
}: {
  packages: any[]
  cta: string
  bankBca?: string
  bankDana?: string
  qrisNote?: string
  packagesError?: string | null
}) {
  const router = useRouter()
  const [f, setF] = useState({
    customer: '',
    customerPhone: '',
    packageId: packages[0]?.id || '',
    qty: 1,
    link: '',
    notes: '',
  })
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const submitLock = useRef(false)
  const [step, setStep] = useState(0)
  const [err, setErr] = useState('')
  const [highlighted, setHighlighted] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploadSession, setUploadSession] = useState<{ orderId: string; uploadToken: string; uploadExpiresAt: number; files: File[] } | null>(null)
  const [uploadProgress, setUploadProgress] = useState('')

  const [orderSuccess, setOrderSuccess] = useState<{
    url: string
    orderId: string
    customer: string
    customerPhone: string
    packageName: string
    total: number | null
    qty: number
    addons: AddOnItem[]
    createdAt: string
  } | null>(null)

  const [showInvoiceModal, setShowInvoiceModal] = useState(false)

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

  async function uploadOrderFiles(orderId: string, uploadToken: string, uploadExpiresAt: number, files: File[]) {
    const failed: File[] = []
    for (let index = 0; index < files.length; index++) {
      const file = files[index]
      setUploadProgress(`Mengunggah bahan ${index + 1}/${files.length}: ${file.name}`)
      try {
        const signResponse = await fetch('/api/orders/files/sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            uploadToken,
            uploadExpiresAt,
            fileName: file.name,
            contentType: file.type,
          }),
        })
        const signed = await signResponse.json()
        if (!signResponse.ok) throw new Error(signed.error || 'Gagal menyiapkan unggahan.')
        const { error } = await anon().storage
          .from('order-uploads')
          .uploadToSignedUrl(signed.path, signed.token, file, {
            contentType: file.type,
            upsert: false,
          })
        if (error) throw error
      } catch (error) {
        console.error('Order file upload failed:', error)
        failed.push(file, ...files.slice(index + 1))
        break
      }
    }
    setUploadProgress('')
    return failed
  }

  async function retryPendingUploads() {
    if (!uploadSession) return
    const remaining = await uploadOrderFiles(uploadSession.orderId, uploadSession.uploadToken, uploadSession.uploadExpiresAt, uploadSession.files)
    if (remaining.length) {
      setUploadSession({ ...uploadSession, files: remaining })
    } else {
      setUploadSession(null)
      setSelectedFiles([])
      setErr('')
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

    if (submitLock.current) return
    submitLock.current = true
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
        }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Gagal menyimpan pesanan')

      if (d.url) {
        const orderId = String(d.orderId || d.order?.id || '')
        const uploadToken = String(d.uploadToken || '')
        const uploadExpiresAt = Number(d.uploadExpiresAt || 0)
        let failedFiles: File[] = []
        if (selectedFiles.length && orderId && uploadToken) {
          failedFiles = await uploadOrderFiles(orderId, uploadToken, uploadExpiresAt, selectedFiles)
          setUploadSession(failedFiles.length ? { orderId, uploadToken, uploadExpiresAt, files: failedFiles } : null)
          if (!failedFiles.length) setSelectedFiles([])
        }
        setOrderSuccess({
          url: d.url,
          orderId,
          customer: f.customer,
          customerPhone: f.customerPhone,
          packageName: p?.name || 'Paket Layanan',
          total: d.order?.total ?? total,
          qty: Number(f.qty) || 1,
          addons: d.order?.addons || selectedAddons,
          createdAt: new Date().toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short',
          }),
        })
      }
    } catch (x: any) {
      setErr(x.message || 'Terjadi kendala saat menghubungkan ke server')
    } finally {
      submitLock.current = false
      setBusy(false)
    }
  }

  if (!packages.length) {
    return (
      <div className="glass-panel p-8 text-center rounded-2xl border border-white/10 max-w-xl mx-auto">
        <p className="text-white font-semibold">{packagesError ? 'Layanan belum dapat dimuat' : 'Belum ada paket aktif yang dapat dipesan saat ini.'}</p>
        <p className="text-sm text-slate-400 mt-2">{packagesError ? 'Koneksi ke database layanan sedang bermasalah. Silakan coba lagi nanti.' : 'Admin belum mengaktifkan paket layanan.'}</p>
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
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-white">Formulir Pemesanan</h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">Cuma beberapa langkah singkat. data lainnya bisa dikonfirmasi lewat WhatsApp.</p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 whitespace-nowrap">Langkah {step+1}/4</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 mt-4" aria-label="Progres formulir">
            {['Data','Layanan','Detail','Selesai'].map((label,i)=>(
              <div key={label} className="min-w-0">
                <div className={`h-1.5 rounded-full ${i<=step?'bg-cyan-400':'bg-white/10'}`} />
                <span className={`block text-[10px] mt-1.5 ${i===step?'text-cyan-300 font-bold':'text-slate-500'}`}>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {step===0 && <section className="grid gap-4">
          <div><h4 className="text-lg font-bold text-white">Kenalan dulu, yuk</h4><p className="text-xs text-slate-400 mt-1">supaya admin tahu harus menghubungi siapa.</p></div>
          <label className="grid gap-1.5 text-sm font-medium text-slate-300">
            <span>Nama <span className="text-rose-400">*</span></span>
            <input className="inp" required maxLength={100} autoComplete="name" placeholder="Nama kamu" value={f.customer} onChange={set('customer')} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-slate-300">
            <span>Nomor WhatsApp aktif <span className="text-rose-400">*</span></span>
            <input className="inp" type="tel" required autoComplete="tel" inputMode="tel" maxLength={25} placeholder="08xxxxxxxxxx" value={f.customerPhone} onChange={set('customerPhone')} />
            <span className="text-[11px] text-slate-500">admin akan mengirim konfirmasi ke nomor ini.</span>
          </label>
        </section>}

        {step===1 && <section className="grid gap-4">
          <div><h4 className="text-lg font-bold text-white">Mau pesan layanan apa?</h4><p className="text-xs text-slate-400 mt-1">pilih layanan yang kamu butuhkan.</p></div>
          <label className="grid gap-1.5 text-sm font-medium text-slate-300">
            <span>Paket layanan <span className="text-rose-400">*</span></span>
            <select className="inp" value={activePackageId} onChange={set('packageId')}>
              {packages.map((x)=><option key={x.id} value={x.id}>{x.name} ({x.category}) — {x.price==null?CONFIRM:rp(x.price)}</option>)}
            </select>
          </label>
          <div className="grid gap-2 text-sm font-medium text-slate-300">
            <span>Jumlah item</span>
            <p className="text-xs text-slate-400">kalau cuma satu, biarkan angka 1.</p>
            <div className="flex items-center gap-3">
              <button type="button" className="ghost w-12 h-11 text-lg font-bold rounded-xl flex items-center justify-center border-white/15" onClick={()=>updateQty(-1)} disabled={Number(f.qty)<=1}>−</button>
              <input className="inp text-center font-bold text-lg" type="number" min={1} max={100} required value={f.qty} onChange={set('qty')} />
              <button type="button" className="ghost w-12 h-11 text-lg font-bold rounded-xl flex items-center justify-center border-white/15" onClick={()=>updateQty(1)} disabled={Number(f.qty)>=100}>+</button>
            </div>
          </div>
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-950/20 p-3 text-xs text-slate-300">
            <span className="text-slate-400">Pilihan kamu:</span> <b className="text-white">{p?.name}</b> · {f.qty||1} item
          </div>
        </section>}

        {step===2 && <section className="grid gap-4">
          <div><h4 className="text-lg font-bold text-white">Ada bahan atau arahan?</h4><p className="text-xs text-slate-400 mt-1">Unggah bahan edit dan kirim tautan video referensi jika punya.</p></div>
          <label className="grid gap-1.5 text-sm font-medium text-slate-300">
            <span>Link referensi konsep <span className="text-xs font-normal text-slate-400">(opsional)</span></span>
            <input className="inp" type="url" maxLength={500} placeholder="https://www.tiktok.com/@.../video/... atau link Instagram/YouTube" value={f.link} onChange={set('link')} />
            <span className="text-[11px] text-slate-500">Tempel link video yang ingin dijadikan contoh gaya edit. Bisa dari TikTok, Instagram, YouTube, atau platform lain.</span>
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-slate-300">
            <span>Catatan singkat <span className="text-xs font-normal text-slate-400">(opsional)</span></span>
            <textarea className="inp" rows={3} maxLength={1000} placeholder="Tulis gaya edit atau arahan khusus jika ada..." value={f.notes} onChange={set('notes')} />
          </label>
          <div className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-200">Bahan foto / video <span className="text-xs font-normal text-slate-500">(opsional)</span></span>
              <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-[10px] font-bold text-cyan-200">MULTI FILE</span>
            </div>
            <label className="group relative flex w-full max-w-md cursor-pointer items-center gap-3 overflow-hidden rounded-xl border border-dashed border-cyan-400/35 bg-gradient-to-r from-cyan-950/35 via-slate-900/60 to-blue-950/30 px-3 py-3 text-left transition-all hover:border-cyan-300/70 hover:bg-cyan-900/20">
              <input
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,video/mp4,video/quicktime,video/webm,video/3gpp,video/x-m4v"
                multiple
                aria-label="Pilih foto atau video bahan edit"
                onChange={(event) => {
                  const incoming = Array.from(event.target.files || [])
                  if (incoming.length) setSelectedFiles((current) => [...current, ...incoming])
                  event.target.value = ''
                }}
              />
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-400/10 text-xl shadow-lg shadow-cyan-950/40 transition-transform group-hover:-translate-y-0.5">⇧</span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-white">Pilih foto atau video</span>
                <span className="mt-0.5 block text-[10px] text-slate-400">Dari perangkat · bisa pilih banyak file</span>
              </span>
              <span className="shrink-0 rounded-lg bg-cyan-400/10 px-2.5 py-1.5 text-[10px] font-bold text-cyan-200 group-hover:bg-cyan-400/20">Pilih file</span>
            </label>
            <p className="text-[11px] leading-relaxed text-slate-500">File dikirim langsung ke penyimpanan privat PAIIZENN. Tidak perlu mengunggah ke Google Drive.</p>
            {selectedFiles.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-cyan-400/20 bg-slate-950/50">
                <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3 py-3">
                  <span className="text-xs font-bold text-cyan-200">{selectedFiles.length} file siap diunggah</span>
                  <button type="button" className="text-[11px] font-semibold text-rose-300 hover:text-rose-200" onClick={() => setSelectedFiles([])}>Hapus semua</button>
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-white/[0.06]">
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center gap-3 px-3 py-2.5 text-[11px] text-slate-300">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-base">{file.type.startsWith('video/') ? '🎬' : '🖼️'}</span>
                      <span className="min-w-0 flex-1 truncate">{file.name}<span className="block text-[10px] text-slate-500">{(file.size / (1024 * 1024)).toFixed(1)} MB</span></span>
                      <button type="button" className="shrink-0 rounded-lg px-2 py-1 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300" aria-label={`Hapus ${file.name}`} onClick={() => setSelectedFiles((current) => current.filter((_, i) => i !== index))}>✕</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <details className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <summary className="cursor-pointer list-none flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-white">✨ Tambahan opsional</span><span className="text-[11px] text-cyan-300">Buka jika perlu</span>
            </summary>
            <p className="text-xs text-slate-400 my-3">nggak wajib dipilih. harga tambahan terlihat sebelum dikirim.</p>
            <div className="grid gap-2">
              {AVAILABLE_ADDONS.map((addon)=>{
                const checked=selectedAddonIds.includes(addon.id)
                return <button key={addon.id} type="button" onClick={()=>toggleAddon(addon.id)} className={`p-3 rounded-xl border flex items-start gap-3 text-left ${checked?'border-cyan-400 bg-cyan-950/40':'border-white/10 bg-panel/60'}`}>
                  <span className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs shrink-0 ${checked?'bg-cyan-500 text-slate-950 border-cyan-400':'border-white/20'}`}>{checked?'✓':''}</span>
                  <span className="flex-1 min-w-0"><span className="flex justify-between gap-2 text-xs font-bold text-white"><span>{addon.icon} {addon.name}</span><span className="text-cyan-400 whitespace-nowrap">+{rp(addon.price)}</span></span><span className="block text-[11px] text-slate-400 mt-1">{addon.desc}</span></span>
                </button>
              })}
            </div>
          </details>
        </section>}

        {step===3 && <section className="grid gap-4">
          <div><h4 className="text-lg font-bold text-white">Cek pesananmu</h4><p className="text-xs text-slate-400 mt-1">pastikan data utama sudah benar sebelum dikirim.</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 grid gap-3 text-sm">
            <div className="flex justify-between gap-3"><span className="text-slate-400">Nama</span><b className="text-white text-right">{f.customer}</b></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">WhatsApp</span><b className="text-white text-right">{f.customerPhone}</b></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Layanan</span><b className="text-white text-right">{p?.name}</b></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Jumlah</span><b className="text-white">{f.qty} item</b></div>
            {f.link&&<div className="grid gap-1"><span className="text-slate-400">Link referensi konsep</span><a href={f.link} target="_blank" rel="noreferrer" className="break-all text-cyan-300 underline">{f.link}</a></div>}
            {f.notes&&<div className="grid gap-1"><span className="text-slate-400">Catatan</span><span className="text-white whitespace-pre-wrap">{f.notes}</span></div>}
            {selectedFiles.length>0&&<div className="flex justify-between gap-3"><span className="text-slate-400">Bahan terlampir</span><b className="text-cyan-300">{selectedFiles.length} file</b></div>}
            {selectedAddons.length>0&&<div className="border-t border-white/10 pt-2"><span className="text-slate-400 block mb-1">Tambahan</span>{selectedAddons.map(a=><div key={a.id} className="flex justify-between gap-2 text-cyan-300 text-xs"><span>{a.name}</span><span>+{rp(a.price)}</span></div>)}</div>}
            <div className="border-t border-white/10 pt-3 flex justify-between items-center gap-3"><span className="text-slate-300 font-semibold">Perkiraan total</span><b className="text-xl text-cyan-400">{total==null?CONFIRM:rp(total)}</b></div>
          </div>
          <p className="text-xs text-slate-400">belum perlu bayar sekarang. admin akan mengonfirmasi harga akhir dan metode pembayaran lewat WhatsApp.</p>
        </section>}

        {err&&<div role="alert" className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-sm">{err}</div>}
        <div className="flex gap-2 pt-2">
          {step>0&&<button type="button" onClick={()=>{setErr('');setStep(s=>s-1)}} className="ghost flex-1 py-3 rounded-xl font-semibold">Kembali</button>}
          {step<3?<button type="button" onClick={()=>{
            setErr('')
            if(step===0&&(!f.customer.trim()||!f.customerPhone.trim())){setErr('isi nama dan nomor WhatsApp dulu, ya.');return}
            if(step===1&&!activePackageId){setErr('pilih salah satu layanan dulu, ya.');return}
            setStep(s=>s+1)
          }} className="btn flex-[2] py-3 rounded-xl font-bold">Lanjutkan <span aria-hidden="true">→</span></button>:
          <button type="submit" className="btn flex-1 py-3 rounded-xl font-bold shadow-lg" disabled={busy}>{busy?'Menyimpan pesanan…':(cta||'Kirim Pesanan')}</button>}
        </div>
        <p className="text-center text-[11px] text-slate-500">data penting saja · tanpa pembayaran di awal · konfirmasi via WhatsApp</p>
      </form>

      {/* Modal Sukses Order */}
      {orderSuccess && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-400/40 shadow-2xl text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 text-3xl flex items-center justify-center mx-auto mb-4 border border-emerald-500/40">
              ✓
            </div>
            <h3 className="text-2xl font-black text-white">Pesanan Tercatat!</h3>
            <p className="text-xs text-slate-300 mt-2">
              Halo <span className="font-bold text-white">{orderSuccess.customer}</span>, detail pesanan Anda sudah tercatat. Lanjutkan ke WhatsApp untuk konfirmasi harga dan pengerjaan.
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
            </div>

            {uploadSession && (
              <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-950/30 p-3 text-left">
                <p className="text-xs font-bold text-amber-200">Pesanan sudah tercatat, tetapi {uploadSession.files.length} file belum berhasil diunggah.</p>
                <p className="mt-1 text-[11px] text-slate-400">Periksa koneksi lalu coba unggah ulang. Jangan membuat pesanan baru.</p>
                {uploadProgress && <p className="mt-2 text-[11px] text-cyan-300">{uploadProgress}</p>}
                <button type="button" onClick={retryPendingUploads} className="mt-3 w-full rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950">Coba unggah lagi</button>
              </div>
            )}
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
                onClick={() => router.push('/')}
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
                  PAIIZENN ORDER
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
                <span className="text-slate-400">Status:</span>
                <span className="text-amber-300 font-semibold">Menunggu konfirmasi admin</span>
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
