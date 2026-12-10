'use client'

import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { anon, rp, isSupabaseConfigured } from '@/lib/db'

const db = anon()

const FIELDS = [
  ['brand', 'Nama Brand'],
  ['tagline', 'Slogan'],
  ['hero_title', 'Judul Utama Website'],
  ['hero_desc', 'Deskripsi Singkat'],
  ['whatsapp', 'Nomor WhatsApp Admin'],
  ['announcement', 'Pengumuman Banner'],
  ['footer', 'Teks Footer'],
]

export default function Admin() {
  const [role, setRole] = useState<string | null>(null) // null = Belum Login (wajib login)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [hasRegisteredAdmin, setHasRegisteredAdmin] = useState<boolean | null>(null)
  const [tab, setTab] = useState('orders')
  const [msg, setMsg] = useState('')
  const [em, setEm] = useState('')
  const [pw, setPw] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [isSetupMode, setIsSetupMode] = useState(false)

  // 1. Periksa sesi login & cek apakah admin pertama sudah ada
  useEffect(() => {
    async function initAuth() {
      setCheckingAuth(true)
      try {
        // Cek apakah database sudah memiliki admin
        const res = await fetch('/api/admin/setup')
        const data = await res.json()
        setHasRegisteredAdmin(data.hasAdmin ?? false)
        if (!data.hasAdmin) {
          setIsSetupMode(true)
        }

        // Cek sesi aktif di browser
        const { data: sessionData } = await db.auth.getSession()
        const session = sessionData?.session

        if (session?.user) {
          setUserEmail(session.user.email || '')
          const { data: adminRow } = await db
            .from('admins')
            .select('role')
            .eq('user_id', session.user.id)
            .maybeSingle()

          if (adminRow?.role) {
            setRole(adminRow.role)
          } else {
            setRole('unauthorized')
          }
        } else {
          setRole(null)
        }
      } catch (err) {
        console.warn('Init auth check error:', err)
        setRole(null)
      } finally {
        setCheckingAuth(false)
      }
    }

    initAuth()
  }, [])

  // 2. Fungsi Login Admin
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    setSubmitting(true)

    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: em.trim(),
        password: pw,
      })

      if (error) {
        setMsg('Email atau password salah: ' + error.message)
      } else if (data?.user) {
        setUserEmail(data.user.email || '')
        const { data: adminRow } = await db
          .from('admins')
          .select('role')
          .eq('user_id', data.user.id)
          .maybeSingle()

        if (adminRow?.role) {
          setRole(adminRow.role)
          setMsg('')
        } else {
          setRole('unauthorized')
        }
      }
    } catch (err: any) {
      setMsg(err.message || 'Terjadi kesalahan sistem saat login.')
    } finally {
      setSubmitting(false)
    }
  }

  // 3. Fungsi Setup Admin Pertama
  async function handleSetupAdmin(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: em.trim(), password: pw }),
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat admin pertama.')
      }

      setMsg('Akun Admin berhasil dibuat! Sedang masuk otomatis…')

      // Login otomatis setelah setup
      const { data: loginData, error: loginErr } = await db.auth.signInWithPassword({
        email: em.trim(),
        password: pw,
      })

      if (loginErr || !loginData.user) {
        setIsSetupMode(false)
        setHasRegisteredAdmin(true)
        setMsg('Akun berhasil dibuat. Silakan login dengan password Anda.')
      } else {
        setUserEmail(loginData.user.email || em.trim())
        setRole('owner')
        setHasRegisteredAdmin(true)
        setIsSetupMode(false)
        setMsg('')
      }
    } catch (err: any) {
      setMsg(err.message || 'Terjadi kesalahan saat pendaftaran.')
    } finally {
      setSubmitting(false)
    }
  }

  // 4. Logout
  async function handleLogout() {
    await db.auth.signOut()
    setRole(null)
    setUserEmail('')
    setEm('')
    setPw('')
    setMsg('Anda telah keluar dari Portal Admin.')
  }

  // Layar Pengecekan Awal Cepat
  if (checkingAuth) {
    return (
      <div className="admin-shell min-h-screen flex flex-col items-center justify-center text-slate-400 p-4">
        <div className="flex items-center gap-3">
          <svg className="animate-spin h-6 w-6 text-cyan-400" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          <span className="text-sm font-medium">Memverifikasi keamanan akses admin…</span>
        </div>
      </div>
    )
  }

  // HALAMAN LOGIN & KEAMANAN (JIKA BELUM LOGIN)
  if (!role || role === 'unauthorized') {
    return (
      <div className="admin-shell min-h-screen flex flex-col justify-center items-center p-4 bg-[#040816]">
        <div className="w-full max-w-md p-8 glass-panel rounded-[28px] border border-blue-400/20 shadow-2xl relative">
          <div className="flex items-center justify-between mb-6">
            <Link
              href="/"
              className="text-xs text-slate-400 hover:text-cyan-400 flex items-center gap-1.5"
            >
              <span className="hidden sm:inline">&larr; Beranda Web</span><span className="sm:hidden">&larr; Beranda</span>
            </Link>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-500/30">
              🔒 Portal Terproteksi
            </span>
          </div>

          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center font-black text-white text-xl mx-auto mb-3 shadow-lg shadow-cyan-500/30">
              P
            </div>
            <h1 className="text-2xl font-black text-white">
              {isSetupMode ? 'Inisialisasi Admin Utama' : 'Masuk Portal Admin'}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {isSetupMode
                ? 'Belum ada admin terdaftar. Daftarkan email & password Anda sebagai Owner.'
                : 'Halaman ini dilindungi. Masukkan kredensial admin Anda untuk melanjutkan.'}
            </p>
          </div>

          {/* Alert Akses Ditolak jika user terdaftar tapi bukan admin */}
          {role === 'unauthorized' && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">
              <p className="font-bold">Akses Ditolak!</p>
              <p className="mt-0.5">
                Akun <b>{userEmail}</b> tidak memiliki hak akses di tabel admin.
              </p>
              <button onClick={handleLogout} className="underline font-bold mt-2 text-rose-200 block">
                Ganti Akun &rarr;
              </button>
            </div>
          )}

          {msg && (
            <div
              role="alert"
              className={`mb-4 p-3.5 rounded-xl text-xs border ${
                msg.includes('berhasil') || msg.includes('Selamat')
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                  : 'bg-rose-950/60 border-rose-800 text-rose-300'
              }`}
            >
              {msg}
            </div>
          )}

          {/* Form Login / Setup */}
          <form onSubmit={isSetupMode ? handleSetupAdmin : handleLogin} className="grid gap-4">
            <label className="grid gap-1.5 text-xs font-semibold text-slate-300">
              <span>Email Admin</span>
              <input
                className="inp"
                type="email"
                required
                placeholder="admin@paiizenn.com"
                value={em}
                onChange={(e) => setEm(e.target.value)}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-slate-300">
              <span>Password</span>
              <input
                className="inp"
                type="password"
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
              />
            </label>

            <button className="btn w-full mt-2 font-bold" disabled={submitting}>
              {submitting
                ? 'Memproses Keamanan…'
                : isSetupMode
                ? '👑 Buat Akun & Masuk Owner'
                : 'Masuk Dashboard'}
            </button>
          </form>

          {/* Pilihan beralih antara setup awal & login */}
          {!hasRegisteredAdmin && (
            <div className="mt-6 pt-5 border-t border-white/10 text-center text-xs">
              {isSetupMode ? (
                <button
                  type="button"
                  onClick={() => setIsSetupMode(false)}
                  className="text-cyan-400 hover:underline"
                >
                  Sudah punya akun? Masuk di sini &rarr;
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsSetupMode(true)}
                  className="text-amber-300 hover:underline font-semibold"
                >
                  ⚙️ Buat Akun Owner Pertama &rarr;
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  // TAMPILAN DASHBOARD ADMIN (HANYA MUNCUL JIKA SUDAH LOGIN SEBAGAI OWNER/EDITOR)
  return (
    <div className="admin-shell min-h-screen flex flex-col bg-[#040816]">
      {/* Top Navbar */}
      <header className="glass-panel border-b border-white/10 sticky top-0 z-40 bg-[#040816]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <Link
              href="/"
              className="shrink-0 text-xs text-slate-400 hover:text-white flex items-center gap-1.5 px-2 sm:px-2.5 py-2 rounded-lg border border-white/10 hover:border-sky-400/40"
            >
              <span className="hidden sm:inline">&larr; Beranda Web</span><span className="sm:hidden">&larr; Beranda</span>
            </Link>
            <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-tr from-blue-600 to-sky-400 flex items-center justify-center font-bold text-white text-sm shadow-md">
              P
            </div>
            <div>
              <span className="font-extrabold text-white text-xs sm:text-base tracking-wide block truncate">
                PAIIZENN Admin Panel
              </span>
              <span className="hidden sm:flex text-[11px] text-sky-400 items-center gap-1 font-medium truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {userEmail} <span className="uppercase text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/30 text-cyan-300">({role})</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleLogout}
              className="ghost text-[11px] sm:text-xs px-2 sm:px-3 py-2 min-h-[40px] text-rose-300 hover:border-rose-400 font-bold whitespace-nowrap"
              title="Keluar dari sesi admin"
            >
              🚪 <span className="hidden sm:inline">Keluar (Logout)</span><span className="sm:hidden">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
        <section className="admin-sonic-banner mb-6 rounded-3xl border border-blue-400/20 bg-gradient-to-r from-blue-950/50 via-slate-950/70 to-slate-950/30 p-5 sm:p-7 relative overflow-hidden">
          <div className="admin-sonic-art" aria-hidden="true"><img src="/sonic-blue-mascot.svg" alt="" className="animate-bounce" style={{ animationDuration: '2.8s' }} /><img src="/sonic-shadow-mascot.svg" alt="" className="animate-pulse" style={{ animationDuration: '3.6s' }} /></div>
          <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full border border-blue-400/15 shadow-[0_0_70px_rgba(0,119,255,0.12)]" />
          <div className="relative z-10">
            <span className="text-[10px] font-black tracking-[.24em] text-sky-300">PAIIZENN / CONTROL CENTER</span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-white">Dashboard <span className="text-sky-400">Admin</span></h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">Kelola pesanan, paket layanan, dan identitas website dari satu tempat.</p>
          </div>
        </section>
        {/* Navigation Tabs */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 items-center mb-8 border-b border-white/10 pb-4">
          {[
            ['orders', '📦 Riwayat Pesanan'],
            ['packages', '🏷️ Kelola Paket Layanan'],
            ['settings', '⚙️ Pengaturan Website'],
          ].map(([k, label]) => (
            <button
              key={k}
              className={`w-full sm:w-auto justify-center px-3 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 ${
                tab === k
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/20'
                  : 'ghost text-slate-300'
              }`}
              onClick={() => {
                setTab(k)
                setMsg('')
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {msg && (
          <div
            role="status"
            className="mb-6 p-4 rounded-xl glass-panel border border-cyan-400/40 text-cyan-300 text-sm flex items-center justify-between"
          >
            <span>{msg}</span>
            <button onClick={() => setMsg('')} className="text-slate-400 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {/* Tab Views */}
        {tab === 'orders' && <OrdersTab say={setMsg} role={role} />}
        {tab === 'packages' && <PackagesTab say={setMsg} role={role} />}
        {tab === 'settings' && <SettingsTab say={setMsg} />}
      </main>
    </div>
  )
}

// TAB 1: ORDERS DASHBOARD
function OrdersTab({ say, role }: any) {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('semua')
  const [search, setSearch] = useState('')
  const [selectedProof, setSelectedProof] = useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null)
  const [editingDelivery, setEditingDelivery] = useState<{ id: string; customer: string; packageName: string; phone: string; currentLink: string } | null>(null)
  const [inputDeliveryLink, setInputDeliveryLink] = useState('')
  const [savingDelivery, setSavingDelivery] = useState(false)
  const [filesForOrder, setFilesForOrder] = useState<any | null>(null)
  const [orderFiles, setOrderFiles] = useState<any[]>([])
  const [loadingOrderFiles, setLoadingOrderFiles] = useState(false)

  const prevOrdersCount = useRef<number | null>(null)

  // Kunci halaman admin saat modal detail atau bahan pesanan terbuka.
  // Scroll hanya aktif di dalam modal, lalu posisi halaman dipulihkan saat modal ditutup.
  useEffect(() => {
    if (!selectedOrder && !filesForOrder) return

    const body = document.body
    const scrollY = window.scrollY
    const previousStyles = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    }

    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.left = '0'
    body.style.right = '0'
    body.style.width = '100%'
    body.style.overflow = 'hidden'

    return () => {
      body.style.position = previousStyles.position
      body.style.top = previousStyles.top
      body.style.left = previousStyles.left
      body.style.right = previousStyles.right
      body.style.width = previousStyles.width
      body.style.overflow = previousStyles.overflow
      window.scrollTo(0, scrollY)
    }
  }, [selectedOrder, filesForOrder])

  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(587.33, ctx.currentTime) // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12) // A5
      gain.gain.setValueAtTime(0.25, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
      osc.start()
      osc.stop(ctx.currentTime + 0.5)
    } catch {
      // Audio autoplay policy
    }
  }

  const getProofUrl = (o: any): string | null => {
    if (o.payment_proof) return o.payment_proof
    if (o.notes && o.notes.includes('[Bukti TF:')) {
      const match = o.notes.match(/\[Bukti TF:\s*(https?:\/\/[^\]]+)\]/)
      if (match) return match[1]
    }
    return null
  }

  const getOrderMeta = (o: any) => {
    let phone = o.customer_phone || ''
    let finalFile = o.final_file_link || ''
    let addons: any[] = []

    if (o.addons) {
      if (Array.isArray(o.addons)) {
        addons = o.addons
      } else if (typeof o.addons === 'string') {
        try {
          addons = JSON.parse(o.addons)
        } catch {
          addons = []
        }
      }
    }

    if (o.notes) {
      if (!phone) {
        const match = o.notes.match(/\[No\. WA:\s*([^\]]+)\]/i)
        if (match) phone = match[1].trim()
      }
      if (!finalFile) {
        const match = o.notes.match(/\[(?:File Final|Hasil Selesai|Download):\s*(https?:\/\/[^\]]+)\]/i)
        if (match) finalFile = match[1].trim()
      }
      if (addons.length === 0) {
        const match = o.notes.match(/\[Add-Ons:\s*([^\]]+)\]/i)
        if (match) {
          addons = match[1].split(',').map((s: string) => ({ name: s.trim() }))
        }
      }
    }

    return { phone, finalFile, addons }
  }

  const cleanOrderNotes = (raw: string) => String(raw || '').replace(/\[(?:No\. WA|Bukti TF|File Final|Hasil Selesai|Download|Add-Ons):[^\]]*\]/gi, '').trim()

  const cleanPhoneForWa = (raw: string) => {
    let digits = raw.replace(/\D/g, '')
    if (digits.startsWith('0')) {
      digits = '62' + digits.slice(1)
    }
    return digits
  }

  const load = async () => {
    setLoading(true)
    try {
      const { data, error } = await db
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })

      if (!error && data) {
        if (prevOrdersCount.current !== null && data.length > prevOrdersCount.current) {
          playChime()
          say('🔔 Pesanan baru baru saja masuk!')
        }
        prevOrdersCount.current = data.length
        setOrders(data)
      }
    } catch (err: any) {
      console.warn('Load orders error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // Polling halus setiap 20 detik jika admin tab terbuka
    const interval = setInterval(load, 20000)
    return () => clearInterval(interval)
  }, [])

  async function showOrderFiles(order: any) {
    setFilesForOrder(order)
    setOrderFiles([])
    setLoadingOrderFiles(true)
    try {
      const { data: sessionData } = await db.auth.getSession()
      const accessToken = sessionData.session?.access_token
      if (!accessToken) throw new Error('Sesi admin berakhir. Silakan login kembali.')
      const response = await fetch(`/api/admin/orders/files?orderId=${encodeURIComponent(order.id)}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Gagal memuat bahan pesanan.')
      setOrderFiles(Array.isArray(data.files) ? data.files : [])
    } catch (error: any) {
      say(error.message || 'Gagal memuat bahan pesanan.')
    } finally {
      setLoadingOrderFiles(false)
    }
  }

  async function updateStatus(id: string, status: string) {
    const { data, error } = await db
      .from('orders')
      .update({ status })
      .eq('id', id)
      .select('id, status')
      .maybeSingle()

    if (error) {
      say('Gagal update: ' + error.message)
      return
    }
    if (!data) {
      say('Status tidak berubah di database. Pesanan tidak ditemukan atau izin admin tidak mencukupi.')
      await load()
      return
    }

    setOrders((current) => current.map((o) => (o.id === id ? { ...o, status: data.status } : o)))
    say('Status pesanan berhasil diperbarui dan diverifikasi di database.')
  }

  async function updatePaymentStatus(order: any, paymentStatus: 'menunggu_verifikasi' | 'lunas' | 'ditolak') {
    if (paymentStatus === 'lunas') {
      if (order.status !== 'selesai') { say('Pembayaran baru bisa dikonfirmasi setelah pesanan selesai.'); return }
      if (!window.confirm('Pastikan bukti pembayaran sudah diperiksa dan dana benar-benar masuk dengan nominal yang sesuai. Konfirmasi sebagai LUNAS?')) return
    }
    try {
      const { data: userData, error: userError } = await db.auth.getUser()
      if (userError || !userData.user) throw new Error('Sesi admin tidak valid. Silakan login kembali.')
      const update = {
        payment_status: paymentStatus,
        payment_verified_at: paymentStatus === 'lunas' ? new Date().toISOString() : null,
        payment_verified_by: paymentStatus === 'lunas' ? userData.user.id : null,
      }
      const { data, error } = await db.from('orders').update(update).eq('id', order.id)
        .select('id, payment_status, payment_verified_at, payment_verified_by').maybeSingle()
      if (error) throw error
      if (!data) throw new Error('Status pembayaran tidak berubah. Periksa izin admin.')
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, ...data } : item))
      setSelectedOrder((current: any) => current?.id === order.id ? { ...current, ...data } : current)
      say(paymentStatus === 'lunas' ? 'Pembayaran dikonfirmasi LUNAS. Unduhan kini terbuka untuk pelanggan.' :
        paymentStatus === 'ditolak' ? 'Bukti pembayaran ditolak. Unduhan tetap terkunci.' :
        'Pembayaran ditandai menunggu verifikasi.')
    } catch (error: any) {
      say('Gagal memperbarui pembayaran: ' + (error?.message || 'Terjadi kesalahan.'))
    }
  }

  async function saveFinalFile(openWaAfter: boolean = false) {
    if (!editingDelivery) return
    const link = inputDeliveryLink.trim()
    if (!link) {
      say('Masukkan link file final (Google Drive / Dropbox / Cloud).')
      return
    }

    setSavingDelivery(true)
    try {
      const { data: savedOrder, error: saveError } = await db
        .from('orders')
        .update({ final_file_link: link, status: 'selesai' })
        .eq('id', editingDelivery.id)
        .select('id, status, final_file_link')
        .maybeSingle()

      if (saveError) throw saveError
      if (!savedOrder || savedOrder.status !== 'selesai' || savedOrder.final_file_link !== link) {
        throw new Error('Perubahan belum terverifikasi di database. Muat ulang pesanan dan coba lagi.')
      }

      setOrders((current) => current.map((o) =>
        o.id === editingDelivery.id
          ? { ...o, status: savedOrder.status, final_file_link: savedOrder.final_file_link }
          : o
      ))
      say('File final berhasil disimpan dan status Selesai terverifikasi di database!')

      if (openWaAfter && editingDelivery.phone) {
        const cleanNum = cleanPhoneForWa(editingDelivery.phone)
        const message = `Halo Kak ${editingDelivery.customer}! 🎬\n\nPesanan edit video *${editingDelivery.packageName}* Kakak telah SELESAI dikerjakan! 🎉\n\nSilakan buka website PAIIZENN dan lacak pesanan untuk menyelesaikan pembayaran. Setelah pembayaran diverifikasi admin, tombol unduh hasil akan otomatis terbuka.\n\nTerima kasih telah mempercayakan karya Anda kepada PAIIZENN. 🙏`
        window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(message)}`, '_blank')
      }

      setEditingDelivery(null)
      setInputDeliveryLink('')
    } catch (e: any) {
      say('Gagal menyimpan file final: ' + e.message)
    } finally {
      setSavingDelivery(false)
    }
  }

  async function deleteOrder(id: string) {
    if (!confirm('Yakin ingin menghapus pesanan ini secara permanen?')) return
    const { data, error } = await db
      .from('orders')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error) {
      say('Gagal menghapus: ' + error.message)
    } else if (!data) {
      say('Pesanan tidak terhapus di database. Data tidak ditemukan atau izin admin tidak mencukupi.')
      await load()
    } else {
      setOrders((current) => current.filter((o) => o.id !== id))
      say('Pesanan berhasil dihapus dan penghapusan terverifikasi di database.')
    }
  }

  const countBy = (s: string) => orders.filter((o) => o.status === s).length
  const totalRevenue = orders
    .filter((o) => o.status !== 'dibatalkan' && o.total != null)
    .reduce((acc, cur) => acc + (cur.total || 0), 0)

  const filteredOrders = orders.filter((o) => {
    const matchStatus = filterStatus === 'semua' ? true : o.status === filterStatus
    const matchSearch =
      search === '' ||
      String(o.customer || '').toLowerCase().includes(search.toLowerCase()) ||
      String(o.package_name || '').toLowerCase().includes(search.toLowerCase()) ||
      String(getOrderMeta(o).phone || '').toLowerCase().includes(search.toLowerCase()) ||
      String(o.ref_link || '').toLowerCase().includes(search.toLowerCase()) ||
      String(o.notes || '').toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchSearch
  });

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-1">
        <h2 className="text-2xl font-black tracking-tight text-white">Pesanan</h2>
        <p className="text-sm text-slate-400">Pantau dan kelola pesanan pelanggan</p>
      </section>

      {/* Ringkasan pesanan */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
          <p className="text-[10px] sm:text-xs text-slate-400">Total pesanan</p>
          <p className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-white">{orders.length.toString().padStart(2, '0')}</p>
        </div>
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.045] p-3 sm:p-4">
          <p className="text-[10px] sm:text-xs text-amber-200/80">Diproses</p>
          <p className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-amber-300">{countBy('diproses').toString().padStart(2, '0')}</p>
        </div>
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.045] p-3 sm:p-4">
          <p className="text-[10px] sm:text-xs text-emerald-200/80">Selesai</p>
          <p className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-emerald-300">{countBy('selesai').toString().padStart(2, '0')}</p>
        </div>
      </section>

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-white">Daftar pesanan</h3>
          <span className="text-[11px] text-slate-500">{filteredOrders.length} pesanan</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <input
            type="text"
            className="inp min-w-0 sm:w-64 text-xs"
            placeholder="Cari nama atau paket…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Filter status pesanan"
              className="inp min-w-0 flex-1 sm:w-36 text-xs"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="semua">Semua status</option>
              <option value="baru">Baru</option>
              <option value="diproses">Diproses</option>
              <option value="selesai">Selesai</option>
              <option value="dibatalkan">Dibatalkan</option>
            </select>
            <button onClick={playChime} className="ghost shrink-0 px-2.5 py-2 text-xs text-amber-300" title="Tes Suara Notifikasi">🔔</button>
            <button onClick={load} className="ghost shrink-0 px-2.5 py-2 text-xs" title="Segarkan Data">↻</button>
          </div>
        </div>
      </section>

      {/* Mobile: kartu pesanan ringkas dan mudah dijangkau */}
      <div className="flex flex-col gap-3 md:hidden">
        {loading ? <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 text-center text-sm text-slate-400">Memuat pesanan…</div> : filteredOrders.length === 0 ? <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 text-center text-sm text-slate-400">Belum ada pesanan yang cocok.</div> : filteredOrders.map((o) => {
          const meta = getOrderMeta(o)
          const statusStyles: Record<string, string> = { baru: 'border-blue-400/20 bg-blue-400/10 text-blue-300', diproses: 'border-amber-400/20 bg-amber-400/10 text-amber-300', selesai: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300', dibatalkan: 'border-rose-400/20 bg-rose-400/10 text-rose-300' }
          const hasNotes = Boolean(cleanOrderNotes(o.notes)), hasReference = Boolean(o.ref_link)
          return (
            <article key={o.id} className="min-w-0 rounded-2xl border border-white/10 bg-[#0b1425]/80 p-3">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-sm font-bold text-white">{o.customer || 'Pelanggan'}</h4>
                  <p className="mt-1 text-[10px] text-slate-500">{new Date(o.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' })} · {new Date(o.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' })} WITA</p>
                </div>
                <select aria-label={`Status pesanan ${o.customer || ''}`} className={`max-w-[118px] shrink-0 rounded-lg border bg-[#101d31] px-2 py-2 text-[10px] font-bold outline-none ${statusStyles[o.status] || statusStyles.baru}`} value={o.status || 'baru'} onChange={(e) => updateStatus(o.id, e.target.value)}>
                  <option value="baru">Baru</option><option value="diproses">Diproses</option><option value="selesai">Selesai</option><option value="dibatalkan">Dibatalkan</option>
                </select>
              </div>
              <div className="mt-2.5 flex min-w-0 items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white">{o.package_name || 'Paket tidak tersedia'}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">{o.qty ?? 1} item{o.unit_price == null ? '' : ` · ${rp(o.unit_price)}/item`}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {hasNotes && <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[9px] font-semibold text-amber-300">Ada arahan</span>}
                    {hasReference && <span className="rounded-full bg-cyan-400/10 px-2 py-0.5 text-[9px] font-semibold text-cyan-300">Referensi</span>}
                    {!hasNotes && !hasReference && <span className="text-[9px] text-slate-600">Tanpa arahan tambahan</span>}
                  </div>
                </div>
                <div className="shrink-0 text-right"><p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Total</p><p className="text-sm font-black text-cyan-300">{o.needs_confirmation || o.total == null ? 'Konfirmasi' : rp(o.total)}</p></div>
              </div>
              <button onClick={() => setSelectedOrder(o)} className="mt-2.5 w-full rounded-lg border border-cyan-400/20 bg-cyan-400/[0.07] px-3 py-2 text-[10px] font-bold text-cyan-200">Detail Pesanan</button>
              <div className="mt-2.5 flex items-center gap-2 border-t border-white/[0.07] pt-2.5">
                {meta.phone ? <a href={`https://wa.me/${cleanPhoneForWa(meta.phone)}`} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center justify-center rounded-lg bg-emerald-500/15 px-2 py-2.5 text-[10px] font-bold text-emerald-300">Chat WA</a> : <span className="flex min-w-0 flex-1 items-center justify-center rounded-lg bg-white/[0.04] px-2 py-2.5 text-[10px] text-slate-600">WA tidak ada</span>}
                {meta.finalFile ? <>
                  <a href={meta.finalFile.startsWith('http') ? meta.finalFile : `https://${meta.finalFile}`} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center justify-center rounded-lg bg-cyan-400/10 px-2 py-2.5 text-[10px] font-bold text-cyan-200">Unduh Final</a>
                  <button onClick={() => { setEditingDelivery({ id: o.id, customer: o.customer || 'Pelanggan', packageName: o.package_name || 'Pesanan', phone: meta.phone, currentLink: meta.finalFile }); setInputDeliveryLink(meta.finalFile) }} className="flex min-w-0 flex-1 items-center justify-center rounded-lg bg-amber-400/10 px-2 py-2.5 text-[10px] font-bold text-amber-200">Ubah Link</button>
                  {meta.phone && <button onClick={() => { const message = `Halo Kak ${o.customer || ''}! 🎬 Pesanan PAIIZENN sudah selesai. Silakan cek status pesanan di website untuk melanjutkan pembayaran dan mengunduh hasil setelah dikonfirmasi admin.`; window.open(`https://wa.me/${cleanPhoneForWa(meta.phone)}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer') }} className="flex min-w-0 flex-1 items-center justify-center rounded-lg bg-violet-400/10 px-2 py-2.5 text-[10px] font-bold text-violet-200">Kirim Notif WA</button>}
                </> : <button onClick={() => { setEditingDelivery({ id: o.id, customer: o.customer || 'Pelanggan', packageName: o.package_name || 'Pesanan', phone: meta.phone, currentLink: '' }); setInputDeliveryLink('') }} className="flex min-w-0 flex-1 items-center justify-center rounded-lg bg-cyan-500 px-2 py-2.5 text-[10px] font-bold text-slate-950">+ Set Link Final</button>}
                {role === 'owner' && <button onClick={() => deleteOrder(o.id)} aria-label="Hapus pesanan" className="shrink-0 rounded-lg px-2.5 py-2 text-sm text-rose-300 hover:bg-rose-500/10">🗑</button>}
              </div>
            </article>
          )
        })}
      </div>

      {/* Desktop: daftar pesanan berbentuk baris-kartu, bukan tabel kolom lama */}
      <div className="hidden md:block">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-400">Memuat pesanan…</div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-white">Belum ada pesanan yang cocok.</p>
            <p className="mt-1 text-xs text-slate-500">Coba ubah pencarian atau filter status.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredOrders.map((o) => {
              const meta = getOrderMeta(o)
              const statusStyles: Record<string, string> = {
                baru: 'border-blue-400/25 bg-blue-400/10 text-blue-300',
                diproses: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
                selesai: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
                dibatalkan: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
              }
              return (
                <article key={o.id} className="group flex min-w-0 flex-col rounded-2xl border border-white/10 bg-[#0b1425]/75 p-4 transition-colors hover:border-cyan-400/25 hover:bg-[#101d31]">
                  <div className="flex items-start justify-between gap-6">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-3">
                        <h4 className="truncate text-sm font-bold text-white">{o.customer || 'Pelanggan'}</h4>
                        <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyles[o.status] || statusStyles.baru}`}>
                          {o.status === 'diproses' ? 'Diproses' : o.status === 'selesai' ? 'Selesai' : o.status === 'dibatalkan' ? 'Dibatalkan' : 'Baru'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {new Date(o.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' })}
                        {' · '}
                        {new Date(o.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' })} WITA
                        {meta.phone ? <><span className="mx-2 text-slate-700">·</span><a href={`https://wa.me/${cleanPhoneForWa(meta.phone)}`} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-emerald-300">WhatsApp ↗</a></> : null}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <select
                        aria-label={`Ubah status ${o.customer || 'pesanan'}`}
                        className={`rounded-full border bg-[#101d31] px-3 py-2 text-[11px] font-semibold outline-none focus:border-cyan-400/50 ${statusStyles[o.status] || statusStyles.baru}`}
                        value={o.status || 'baru'}
                        onChange={(e) => updateStatus(o.id, e.target.value)}
                      >
                        <option value="baru">Baru</option>
                        <option value="diproses">Diproses</option>
                        <option value="selesai">Selesai</option>
                        <option value="dibatalkan">Dibatalkan</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-6 rounded-xl border border-white/[0.06] bg-black/15 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-100">{o.package_name || 'Paket tidak tersedia'}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{o.qty ?? 1} item{o.unit_price == null ? '' : ` · ${rp(o.unit_price)}/item`}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-500">Total pesanan</p>
                      <p className="mt-0.5 text-lg font-black tracking-tight text-cyan-300">{o.needs_confirmation || o.total == null ? 'Konfirmasi' : rp(o.total)}</p>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-4 border-t border-white/[0.07] pt-3">
                    <div className="flex min-w-0 items-center gap-2 text-[11px]">
                      {meta.finalFile ? (
                        <><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" /><a href={meta.finalFile.startsWith('http') ? meta.finalFile : `https://${meta.finalFile}`} target="_blank" rel="noreferrer" className="truncate text-emerald-300 hover:underline">File final tersedia ↗</a></>
                      ) : (
                        <><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" /><span className="text-slate-500">File final belum tersedia</span></>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button onClick={() => setSelectedOrder(o)} className="rounded-lg border border-cyan-400/20 bg-cyan-400/[0.06] px-3.5 py-2 text-[11px] font-bold text-cyan-200 transition-colors hover:bg-cyan-400/15">Detail Pesanan</button>
                      {role === 'owner' && <button onClick={() => deleteOrder(o.id)} className="rounded-lg px-2.5 py-2 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/10">Hapus</button>}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal Detail Pesanan Pelanggan */}
      {selectedOrder && (() => {
        const detailMeta = getOrderMeta(selectedOrder)
        const detailNotes = cleanOrderNotes(selectedOrder.notes)
        const proofUrl = getProofUrl(selectedOrder)
        const detailStatus = selectedOrder.status || 'baru'
        const statusLabel: Record<string, string> = {
          baru: '⏳ Baru',
          diproses: '⚙️ Diproses',
          selesai: '✅ Selesai',
          dibatalkan: '❌ Dibatalkan',
        }
        return (
          <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overscroll-contain" onClick={() => setSelectedOrder(null)}>
            <section className="glass-panel w-full max-w-2xl max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-3xl border border-cyan-400/35 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 text-slate-200 shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-black tracking-widest text-cyan-300">DETAIL PESANAN PAIIZENN</p>
                  <h3 className="mt-1 text-xl font-black text-white break-words">{selectedOrder.customer || 'Pelanggan'}</h3>
                  <p className="mt-1 text-[11px] text-slate-400">ID: #{String(selectedOrder.id).slice(0, 8).toUpperCase()} · {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString('id-ID') : 'Tanggal tidak tersedia'}</p>
                </div>
                <button onClick={() => setSelectedOrder(null)} className="ghost shrink-0 px-3 py-2" aria-label="Tutup detail">✕</button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
                <div className="rounded-xl border border-white/10 bg-white/[.03] p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Nama pelanggan</p>
                  <p className="mt-1 text-sm font-bold text-white break-words">{selectedOrder.customer || '—'}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[.03] p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">WhatsApp</p>
                  <p className="mt-1 text-sm font-bold text-white break-all">{detailMeta.phone || '—'}</p>
                  {detailMeta.phone && <a className="mt-1 inline-block text-xs font-bold text-emerald-300" target="_blank" rel="noreferrer" href={`https://wa.me/${cleanPhoneForWa(detailMeta.phone)}`}>💬 Chat pelanggan ↗</a>}
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[.03] p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Paket layanan</p>
                  <p className="mt-1 text-sm font-bold text-white break-words">{selectedOrder.package_name || '—'}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[.03] p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Jumlah pesanan</p>
                  <p className="mt-1 text-sm font-bold text-white">{selectedOrder.qty ?? 1} item</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[.03] p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Harga satuan</p>
                  <p className="mt-1 text-sm font-bold text-white">{selectedOrder.unit_price == null ? 'Perlu konfirmasi' : rp(selectedOrder.unit_price)}</p>
                </div>
                <div className="rounded-xl border border-cyan-400/20 bg-cyan-950/20 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-cyan-300">Total biaya</p>
                  <p className="mt-1 text-lg font-black text-cyan-200">{selectedOrder.needs_confirmation || selectedOrder.total == null ? 'Perlu konfirmasi' : rp(selectedOrder.total)}</p>
                </div>
              </div>

              {detailMeta.addons.length > 0 && (
                <div className="mt-3 rounded-xl border border-white/10 bg-white/[.03] p-3">
                  <p className="text-xs font-bold text-white">Tambahan pesanan</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {detailMeta.addons.map((addon: any, index: number) => (
                      <span key={index} className="rounded-lg border border-cyan-500/20 bg-cyan-950/40 px-2.5 py-1 text-[11px] text-cyan-200">{addon.name || addon}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-3 rounded-xl border border-white/10 bg-white/[.03] p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-white">Status Pembayaran</p>
                    <p className="mt-1 text-[11px] text-slate-400">Status: <b className={selectedOrder.payment_status === 'lunas' ? 'text-emerald-300' : selectedOrder.payment_status === 'ditolak' ? 'text-rose-300' : 'text-amber-300'}>{selectedOrder.payment_status === 'lunas' ? 'LUNAS' : selectedOrder.payment_status === 'ditolak' ? 'DITOLAK' : selectedOrder.payment_status === 'menunggu_verifikasi' ? 'MENUNGGU VERIFIKASI' : 'BELUM BAYAR'}</b></p>
                    {selectedOrder.payment_verified_at && <p className="mt-1 text-[10px] text-slate-500">Diverifikasi: {new Date(selectedOrder.payment_verified_at).toLocaleString('id-ID', { timeZone: 'Asia/Makassar' })} WITA</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => updatePaymentStatus(selectedOrder, 'menunggu_verifikasi')} className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[10px] font-bold text-amber-200">Menunggu</button>
                    <button type="button" onClick={() => updatePaymentStatus(selectedOrder, 'ditolak')} className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-[10px] font-bold text-rose-200">Tolak</button>
                    <button type="button" onClick={() => updatePaymentStatus(selectedOrder, 'lunas')} disabled={selectedOrder.payment_status === 'lunas'} className="rounded-lg bg-emerald-400 px-3 py-2 text-[10px] font-black text-slate-950 disabled:opacity-50">✓ Konfirmasi Lunas</button>
                  </div>
                </div>
                {selectedOrder.payment_status === 'lunas' && <p className="mt-2 text-[10px] text-emerald-300">Hasil unduhan pelanggan sudah dibuka.</p>}
              </div>
              <div className="mt-3 rounded-xl border border-white/10 bg-white/[.03] p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-white">Bukti Pembayaran</p>
                    <p className="mt-1 text-[11px] text-slate-400">{proofUrl ? 'Bukti transfer telah diunggah.' : 'Belum ada bukti pembayaran.'}</p>
                  </div>
                  {proofUrl && <button onClick={() => setSelectedProof(proofUrl)} className="text-[11px] font-bold text-emerald-300 underline whitespace-nowrap">Lihat ukuran penuh ↗</button>}
                </div>
                {proofUrl && (
                  <button type="button" onClick={() => setSelectedProof(proofUrl)} className="mt-3 block w-full text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={proofUrl} alt="Bukti pembayaran pelanggan" className="max-h-64 w-auto max-w-full rounded-lg border border-white/10 object-contain" />
                  </button>
                )}
              </div>

              <div className="mt-3 rounded-xl border border-sky-400/20 bg-sky-950/15 p-3">
                <p className="text-xs font-bold text-sky-200">Log Waktu / Status</p>
                <p className="mt-1 text-[11px] text-slate-300">Pesanan diterima: {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA' : 'Waktu tidak tersedia'}</p>
                <p className="mt-1 text-[11px] text-slate-400">Status saat ini: <b className="text-cyan-200">{statusLabel[detailStatus] || detailStatus}</b></p>
              </div>

              <div className="mt-3 space-y-3">
                <div className="rounded-xl border border-cyan-400/20 bg-cyan-950/15 p-3">
                  <p className="text-xs font-bold text-cyan-200">Referensi konsep</p>
                  {selectedOrder.ref_link ? <a className="mt-1 block break-all text-xs text-cyan-300 underline" href={selectedOrder.ref_link.startsWith('http') ? selectedOrder.ref_link : `https://${selectedOrder.ref_link}`} target="_blank" rel="noreferrer">{selectedOrder.ref_link}</a> : <p className="mt-1 text-xs text-slate-500">Pelanggan tidak memberikan link referensi.</p>}
                </div>
                <div className="rounded-xl border border-amber-400/20 bg-amber-950/15 p-3">
                  <p className="text-xs font-bold text-amber-300">Arahan / catatan pelanggan</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-200">{detailNotes || 'Tidak ada catatan tambahan.'}</p>
                </div>
                <div className="rounded-xl border border-violet-400/20 bg-violet-950/15 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div><p className="text-xs font-bold text-violet-200">Bahan foto / video</p><p className="mt-1 text-[11px] text-slate-400">Buka pratinjau atau unduh file asli pelanggan.</p></div>
                    <button onClick={() => { const order = selectedOrder; setSelectedOrder(null); showOrderFiles(order) }} className="shrink-0 rounded-lg bg-violet-400/15 px-3 py-2 text-[11px] font-bold text-violet-200">🖼️ Lihat bahan</button>
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[.03] p-3">
                  <p className="text-xs font-bold text-white">Hasil / file final</p>
                  {detailMeta.finalFile ? (
                    <a className="mt-1 inline-block break-all text-xs font-semibold text-cyan-300 underline" href={detailMeta.finalFile.startsWith('http') ? detailMeta.finalFile : `https://${detailMeta.finalFile}`} target="_blank" rel="noreferrer">🎬 Buka file final ↗</a>
                  ) : <p className="mt-1 text-xs text-slate-500">Link hasil edit belum ditambahkan.</p>}
                  <button
                    type="button"
                    onClick={() => {
                      const order = selectedOrder
                      setSelectedOrder(null)
                      setEditingDelivery({
                        id: order.id,
                        customer: order.customer || 'Pelanggan',
                        packageName: order.package_name || 'Pesanan',
                        phone: detailMeta.phone,
                        currentLink: detailMeta.finalFile || '',
                      })
                      setInputDeliveryLink(detailMeta.finalFile || '')
                    }}
                    className="mt-3 w-full rounded-lg bg-cyan-500 px-3 py-2.5 text-xs font-black text-slate-950 hover:bg-cyan-400"
                  >
                    {detailMeta.finalFile ? '✎ Ubah Link Hasil Edit' : '+ Tambahkan Link Hasil Edit'}
                  </button>
                </div>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="btn mt-4 w-full py-2.5 text-sm font-bold">Tutup Detail</button>
            </section>
          </div>
        )
      })()}

      {/* Modal Input Link File Final */}
      {editingDelivery && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-panel p-6 rounded-3xl border border-cyan-500/40 shadow-2xl relative text-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <span>🎬 Serahkan File Video Final</span>
              </h3>
              <button
                onClick={() => setEditingDelivery(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 mb-4">
              Lampirkan link Google Drive / Dropbox hasil edit video untuk <b>{editingDelivery.customer}</b> ({editingDelivery.packageName}). Klien dapat langsung mengunduhnya di menu <b>Lacak Pesanan</b>.
            </p>

            <label className="grid gap-1.5 text-xs font-semibold text-slate-300 mb-4">
              <span>Link File Download (Cloud / Drive):</span>
              <input
                className="inp text-xs"
                placeholder="https://drive.google.com/file/d/..."
                value={inputDeliveryLink}
                onChange={(e) => setInputDeliveryLink(e.target.value)}
              />
            </label>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => saveFinalFile(false)}
                disabled={savingDelivery}
                className="btn w-full text-xs font-bold py-2.5 rounded-xl shadow-lg"
              >
                {savingDelivery ? 'Menyimpan…' : '✓ Simpan & Tandai Pesanan Selesai'}
              </button>

              {editingDelivery.phone && (
                <button
                  onClick={() => saveFinalFile(true)}
                  disabled={savingDelivery}
                  className="w-full text-xs font-bold py-2.5 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5"
                >
                  <span>💬 Simpan &amp; Kirim Notif ke WhatsApp Pelanggan</span>
                </button>
              )}

              <button
                onClick={() => setEditingDelivery(null)}
                className="ghost w-full text-xs py-2 text-slate-400 hover:text-white"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Bahan Foto / Video Pesanan */}
      {filesForOrder && (
        <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-xl w-full glass-panel p-5 sm:p-6 rounded-3xl border border-violet-500/40 shadow-2xl text-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 mb-4">
              <div>
                <h3 className="font-bold text-white">Bahan Pesanan</h3>
                <p className="text-[11px] text-slate-400">{filesForOrder.customer} · #{String(filesForOrder.id).slice(0, 8).toUpperCase()}</p>
              </div>
              <button onClick={() => setFilesForOrder(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            {loadingOrderFiles ? (
              <p className="py-8 text-center text-sm text-slate-400">Memuat foto dan video…</p>
            ) : orderFiles.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">Belum ada foto atau video yang diunggah untuk pesanan ini.</p>
            ) : (
              <div className="max-h-[65vh] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
                {orderFiles.map((file, index) => {
                  const type = String(file.contentType || '').toLowerCase()
                  const isVideo = type.startsWith('video/') || /\\.(mp4|mov|webm|3gp|m4v)$/i.test(file.name || '')
                  const isImage = type.startsWith('image/') || /\\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || '')
                  return (
                    <div key={file.name || index} className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[.03]">
                      <div className="flex aspect-video items-center justify-center overflow-hidden bg-black/40">
                        {isImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={file.url} alt={file.name || 'Foto bahan pesanan'} className="h-full w-full object-contain" loading="lazy" />
                        ) : isVideo ? (
                          <video src={file.url} controls preload="metadata" className="h-full w-full object-contain" />
                        ) : (
                          <span className="text-3xl">📎</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 p-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-white">{file.name}</p>
                          <p className="text-[10px] text-slate-500">{file.size ? `${(Number(file.size) / (1024 * 1024)).toFixed(1)} MB` : 'File pesanan'}</p>
                        </div>
                        <a href={file.downloadUrl || file.url} download={file.name} className="shrink-0 rounded-lg bg-cyan-500/15 px-3 py-2 text-[11px] font-bold text-cyan-200">⬇ Download</a>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            <button onClick={() => setFilesForOrder(null)} className="ghost mt-4 w-full rounded-xl py-2.5 text-xs">Tutup</button>
          </div>
        </div>
      )}

      {/* Modal Pratinjau Bukti Transfer */}
      {selectedProof && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-lg w-full glass-panel p-6 rounded-3xl border border-cyan-500/40 shadow-2xl relative text-center">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <span>🧾 Bukti Pembayaran / Transfer</span>
              </h3>
              <button
                onClick={() => setSelectedProof(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[65vh] overflow-auto rounded-xl border border-white/10 bg-black/60 p-2 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedProof}
                alt="Bukti Transfer"
                className="max-w-full max-h-[60vh] object-contain rounded-lg"
              />
            </div>

            <div className="flex gap-3 mt-4">
              <a
                href={selectedProof}
                target="_blank"
                rel="noreferrer"
                className="btn flex-1 text-xs py-2 font-bold"
              >
                Buka Ukuran Asli ↗
              </a>
              <button
                onClick={() => setSelectedProof(null)}
                className="ghost flex-1 text-xs py-2"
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

// TAB 2: PACKAGES MANAGEMENT
function PackagesTab({ say, role }: any) {
  const [packages, setPackages] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [editingPackage, setEditingPackage] = useState<any | null>(null)
  const pageSize = 8

  const load = async () => {
    setLoading(true)
    try {
      const { data, error } = await db.from('packages').select('*').order('created_at', { ascending: true }).order('id', { ascending: true })
      if (error) throw error
      setPackages(data || [])
    } catch (err: any) {
      console.warn('Load packages error:', err)
      say('Gagal memuat paket: ' + (err.message || 'Periksa koneksi database.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filteredPackages = packages.filter((pkg) => {
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || [pkg.name, pkg.category, pkg.description]
      .some((value) => String(value || '').toLowerCase().includes(query))
    return matchesSearch && (statusFilter === 'all' || pkg.status === statusFilter)
  })

  const totalPages = Math.max(1, Math.ceil(filteredPackages.length / pageSize))
  const visiblePackages = filteredPackages.slice((page - 1) * pageSize, page * pageSize)

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  function openNewPackage() {
    setEditingPackage({
      name: '',
      category: 'Video',
      description: '',
      price: '',
      status: 'active',
      features: [],
      is_popular: false,
    })
  }

  function openEditPackage(pkg: any) {
    setEditingPackage({ ...pkg, price: pkg.price ?? '' })
  }

  async function savePackage(e: React.FormEvent) {
    e.preventDefault()
    if (!editingPackage || saving) return

    const name = String(editingPackage.name || '').trim()
    const price = editingPackage.price === '' || editingPackage.price == null
      ? null
      : Number(editingPackage.price)

    if (!name) {
      say('Nama paket wajib diisi.')
      return
    }
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      say('Harga harus berupa angka nol atau lebih.')
      return
    }

    const payload = {
      name,
      category: String(editingPackage.category || 'Video').trim() || 'Video',
      description: String(editingPackage.description || '').trim(),
      features: (Array.isArray(editingPackage.features) ? editingPackage.features : String(editingPackage.features || '').split('\n'))
        .map((feature: string) => String(feature).trim())
        .filter(Boolean),
      price,
      is_popular: Boolean(editingPackage.is_popular),
      status: editingPackage.status || 'active',
    }

    setSaving(true)
    try {
      const result = editingPackage.id
        ? await db.from('packages').update(payload).eq('id', editingPackage.id).select('id').maybeSingle()
        : await db.from('packages').insert(payload).select('id').single()

      if (result.error) throw result.error
      if (!result.data?.id) {
        throw new Error('Tidak ada baris paket yang berhasil diubah. Periksa izin UPDATE/RLS admin pada tabel packages.')
      }
      say(editingPackage.id ? 'Paket berhasil diperbarui dan diverifikasi di database.' : 'Paket baru berhasil ditambahkan dan diverifikasi di database.')
      setEditingPackage(null)
      await load()
    } catch (err: any) {
      say('Gagal menyimpan paket: ' + (err.message || 'Terjadi kesalahan.'))
    } finally {
      setSaving(false)
    }
  }

  async function deletePackage(pkg: any) {
    if (role !== 'owner') return
    if (!confirm('Hapus paket "' + pkg.name + '"? Tindakan ini tidak dapat dibatalkan.')) return

    try {
      const { error } = await db.from('packages').delete().eq('id', pkg.id)
      if (error) throw error
      say('Paket berhasil dihapus.')
      await load()
    } catch (err: any) {
      say('Gagal menghapus paket: ' + (err.message || 'Terjadi kesalahan.'))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Paket Layanan</h2>
          <p className="text-xs text-slate-400 mt-1">Tambah, ubah, atau nonaktifkan paket dari satu tempat.</p>
        </div>
        <button className="btn text-sm px-4 py-2.5" onClick={openNewPackage}>+ Tambah Paket</button>
      </div>

      <div className="glass-panel rounded-2xl border border-white/10 p-3 flex flex-col sm:flex-row gap-2">
        <input
          className="inp text-sm flex-1"
          placeholder="Cari nama atau kategori paket…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
        <select
          className="inp text-sm sm:w-40"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
        >
          <option value="all">Semua status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
          <option value="archived">Arsip</option>
        </select>
      </div>

      <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">Memuat paket…</p>
        ) : visiblePackages.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-white">Paket tidak ditemukan</p>
            <p className="text-xs text-slate-400 mt-1">Ubah pencarian atau tambahkan paket baru.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="packages-table w-full min-w-[620px] text-left">
              <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3">Nama Paket</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Harga</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {visiblePackages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-white/[0.025]">
                    <td className="px-4 py-3">
                      <div className="text-sm font-semibold text-white">{pkg.name}</div>
                      {pkg.description ? <div className="text-xs text-slate-500 mt-0.5 max-w-xs truncate">{pkg.description}</div> : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{pkg.category || '—'}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-cyan-300 whitespace-nowrap">
                      {pkg.price == null ? 'Konfirmasi' : rp(pkg.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${pkg.status === 'active' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-500/15 text-slate-300'}`}>
                        {pkg.status === 'active' ? 'Aktif' : pkg.status === 'archived' ? 'Arsip' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button className="ghost text-xs px-3 py-2" onClick={() => openEditPackage(pkg)}>Edit</button>
                        {role === 'owner' && (
                          <button className="ghost text-xs px-3 py-2 text-rose-300" onClick={() => deletePackage(pkg)}>Hapus</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-xs text-slate-400">
          {filteredPackages.length === 0 ? '0 paket' : `Menampilkan ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filteredPackages.length)} dari ${filteredPackages.length} paket`}
        </p>
        <div className="flex items-center gap-2">
          <button className="ghost text-xs px-3 py-2" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Sebelumnya</button>
          <span className="text-xs text-slate-300">Halaman {page}/{totalPages}</span>
          <button className="ghost text-xs px-3 py-2" disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Berikutnya</button>
        </div>
      </div>

      {editingPackage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <form onSubmit={savePackage} className="glass-panel w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-cyan-400/30 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white">{editingPackage.id ? 'Edit Paket' : 'Tambah Paket Baru'}</h3>
                <p className="text-xs text-slate-400 mt-1">Isi informasi paket, lalu simpan.</p>
              </div>
              <button type="button" className="ghost px-3 py-2 text-sm" onClick={() => setEditingPackage(null)}>✕</button>
            </div>

            <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
              Nama Paket *
              <input autoFocus required className="inp w-full" value={editingPackage.name || ''} onChange={(e) => setEditingPackage((current: any) => ({ ...current, name: e.target.value }))} placeholder="Contoh: Edit Video Premium" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                Kategori
                <input className="inp w-full" value={editingPackage.category || ''} onChange={(e) => setEditingPackage((current: any) => ({ ...current, category: e.target.value }))} placeholder="Video / Foto / Logo" />
              </label>
              <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                Harga (Rp)
                <input className="inp w-full" type="number" min="0" step="1" value={editingPackage.price} onChange={(e) => setEditingPackage((current: any) => ({ ...current, price: e.target.value }))} placeholder="Kosongkan jika perlu konfirmasi" />
              </label>
            </div>
            <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
              Deskripsi
              <textarea className="inp w-full" rows={3} value={editingPackage.description || ''} onChange={(e) => setEditingPackage((current: any) => ({ ...current, description: e.target.value }))} placeholder="Keterangan singkat paket (opsional)" />
            </label>
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <span className="block text-xs font-bold text-white">Tandai sebagai Populer</span>
                  <span className="block text-[11px] text-slate-400 mt-0.5">Tampilkan label “Paling Populer” pada kartu paket ini.</span>
                </span>
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-amber-400 shrink-0"
                  checked={Boolean(editingPackage.is_popular)}
                  onChange={(e) => setEditingPackage((current: any) => ({ ...current, is_popular: e.target.checked }))}
                />
              </label>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">Daftar Fitur Paket</span>
                <button
                  type="button"
                  className="ghost text-xs px-3 py-2"
                  onClick={() => setEditingPackage((current: any) => ({ ...current, features: [...(Array.isArray(current.features) ? current.features : []), ''] }))}
                >+ Tambah Fitur</button>
              </div>
              {(Array.isArray(editingPackage.features) ? editingPackage.features : []).map((feature: string, index: number) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500 w-5 text-center shrink-0">{index + 1}.</span>
                  <input
                    className="inp min-w-0 flex-1 text-xs"
                    value={feature}
                    onChange={(e) => setEditingPackage((current: any) => ({ ...current, features: current.features.map((item: string, i: number) => i === index ? e.target.value : item) }))}
                    placeholder="Tulis fitur paket…"
                  />
                  <button
                    type="button"
                    className="ghost px-3 py-2 text-rose-300"
                    aria-label="Hapus fitur"
                    onClick={() => setEditingPackage((current: any) => ({ ...current, features: current.features.filter((_: string, i: number) => i !== index) }))}
                  >✕</button>
                </div>
              ))}
              <span className="block text-[11px] font-normal text-slate-500">Setiap fitur bisa diubah atau dihapus sendiri. Tambahkan baris baru jika diperlukan.</span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                Status
                <select className="inp w-full" value={editingPackage.status || 'active'} onChange={(e) => setEditingPackage((current: any) => ({ ...current, status: e.target.value }))}>
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                  <option value="archived">Arsip</option>
                </select>
              </label>
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
              <button type="button" className="ghost flex-1 py-2.5 text-sm" onClick={() => setEditingPackage(null)}>Batal</button>
              <button type="submit" className="btn flex-1 py-2.5 text-sm font-bold" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Paket'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

// TAB 3: SETTINGS EDITOR
function SettingsTab({ say }: any) {
  const [vals, setVals] = useState<Record<string, string>>({})
  const [qrisFile, setQrisFile] = useState<File | null>(null)
  const [qrisPreview, setQrisPreview] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function loadSettings() {
      try {
        const { data, error } = await db.from('settings').select('key,value')
        if (error) throw error
        if (data?.length) {
          const next = Object.fromEntries(data.map((r: any) => [r.key, r.value]))
          setVals(next)
          setQrisPreview(next.qris_image || '')
        }
      } catch (err: any) {
        console.warn('Load settings error:', err)
        say('Gagal memuat pengaturan: ' + (err.message || 'Periksa koneksi database.'))
      } finally {
        setLoading(false)
      }
    }
    loadSettings()
  }, [])

  async function handleSave() {
    if (loading || saving) return
    setSaving(true)
    try {
      let nextVals = { ...vals }

      if (qrisFile) {
        const { data: sessionData, error: sessionError } = await db.auth.getSession()
        if (sessionError || !sessionData.session?.access_token) {
          throw new Error('Sesi admin berakhir. Silakan login kembali.')
        }

        const formData = new FormData()
        formData.append('file', qrisFile)
        const uploadResponse = await fetch('/api/admin/qris', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
          body: formData,
        })
        const uploadData = await uploadResponse.json()
        if (!uploadResponse.ok || !uploadData.url) {
          throw new Error(uploadData.error || 'Gagal mengunggah QRIS.')
        }
        nextVals.qris_image = uploadData.url
      }

      const rows = [
        ...FIELDS.map(([key]) => ({ key, value: nextVals[key] || '' })),
        { key: 'qris_image', value: nextVals.qris_image || '' },
      ]
      const { error } = await db.from('settings').upsert(rows, { onConflict: 'key' })
      if (error) throw error

      setVals(nextVals)
      setQrisPreview(nextVals.qris_image || '')
      setQrisFile(null)
      say('Pengaturan website dan QRIS berhasil disimpan!')
    } catch (err: any) {
      say('Gagal menyimpan: ' + (err.message || 'Terjadi kesalahan.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="text-slate-400 text-sm">Memuat pengaturan…</p>
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Pengaturan Website</h2>
        <p className="text-xs text-slate-400">Atur informasi utama website dan unggah QRIS pembayaran.</p>
      </div>

      <div className="grid gap-4">
        {FIELDS.map(([k, label]) => (
          <label key={k} className="grid gap-1.5 text-xs font-semibold text-slate-300">
            <span>{label}</span>
            {k === 'hero_desc' || k === 'announcement' ? (
              <textarea
                className="inp text-xs"
                rows={3}
                value={vals[k] || ''}
                onChange={(e) => setVals({ ...vals, [k]: e.target.value })}
              />
            ) : (
              <input
                className="inp"
                value={vals[k] || ''}
                onChange={(e) => setVals({ ...vals, [k]: e.target.value })}
              />
            )}
          </label>
        ))}
      </div>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-white">QRIS Pembayaran</h3>
          <p className="text-xs text-slate-400 mt-1">Unggah satu gambar QRIS. Gambar ini akan disimpan dan bisa digunakan pada halaman pembayaran.</p>
        </div>

        {qrisPreview ? (
          <div className="rounded-xl border border-white/10 bg-black/30 p-3 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrisPreview} alt="QRIS pembayaran PAIIZENN" className="max-h-64 max-w-full object-contain rounded-lg" />
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-white/20 p-8 text-center text-xs text-slate-400">
            QRIS belum diunggah.
          </div>
        )}

        <label className="block text-xs font-semibold text-slate-300 space-y-2">
          <span>Pilih foto QRIS</span>
          <input
            className="inp w-full"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0] || null
              if (!file) return
              if (file.size > 5 * 1024 * 1024) {
                say('Ukuran gambar maksimal 5 MB.')
                e.target.value = ''
                return
              }
              setQrisFile(file)
              setQrisPreview(URL.createObjectURL(file))
            }}
          />
          <span className="block text-[11px] font-normal text-slate-500">Format JPG, PNG, atau WebP. Maksimal 5 MB.</span>
        </label>
        {qrisFile && <p className="text-xs text-cyan-300">Gambar baru dipilih: {qrisFile.name}. Klik Simpan Perubahan untuk mengunggahnya.</p>}
      </section>

      <button className="btn px-6 py-3 font-bold text-sm" disabled={saving} onClick={handleSave}>
        {saving ? 'Menyimpan…' : 'Simpan Perubahan'}
      </button>
    </div>
  )
}