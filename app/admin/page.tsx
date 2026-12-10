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
        const message = `Halo Kak ${editingDelivery.customer}! 🎬\n\nPesanan edit video *${editingDelivery.packageName}* Kakak telah SELESAI dikerjakan! 🎉\n\nBerikut link download hasil video resolusi penuh:\n${link}\n\nTerima kasih banyak telah mempercayakan karya Anda kepada PAIIZENN. Semoga puas dengan hasil editannya ya! 🙏`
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
  })

  return (
    <div className="space-y-6">
      <div className="mb-2"><h2 className="text-xl font-black text-white">Pesanan Pelanggan</h2><p className="mt-1 text-xs text-slate-400">Periksa data pemesan, paket, arahan edit, referensi, dan bahan sebelum mulai mengerjakan.</p></div>
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-white/10">
          <div className="text-xs text-slate-400">Total Masuk</div>
          <div className="text-2xl font-black text-white mt-1">{orders.length}</div>
        </div>
        <div className="glass-panel p-4 rounded-2xl border border-blue-500/30 bg-blue-950/20">
          <div className="text-xs text-blue-300">Pesanan Baru</div>
          <div className="text-2xl font-black text-blue-400 mt-1">{countBy('baru')}</div>
        </div>
        <div className="glass-panel p-4 rounded-2xl border border-amber-500/30 bg-amber-950/20">
          <div className="text-xs text-amber-300">Diproses</div>
          <div className="text-2xl font-black text-amber-400 mt-1">{countBy('diproses')}</div>
        </div>
        <div className="glass-panel p-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/20">
          <div className="text-xs text-emerald-300">Selesai</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{countBy('selesai')}</div>
        </div>
        <div className="glass-panel p-4 rounded-2xl border border-cyan-500/30 bg-cyan-950/20 col-span-2 lg:col-span-1">
          <div className="text-xs text-cyan-300">Est. Omzet Aktif</div>
          <div className="text-xl sm:text-2xl font-black text-cyan-400 mt-1">{rp(totalRevenue)}</div>
        </div>
      </div>

      {/* Filter, Search, and Audio Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            className="inp text-sm pl-10"
            placeholder="Cari nama, WhatsApp, paket, referensi, atau catatan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <svg
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['semua', 'baru', 'diproses', 'selesai', 'dibatalkan'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                filterStatus === st
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {st}
            </button>
          ))}
          <button
            onClick={playChime}
            className="ghost px-2.5 py-1.5 rounded-lg text-xs text-amber-300 hover:border-amber-400 flex items-center gap-1"
            title="Tes Suara Notifikasi"
          >
            <span>🔔 Tes Bel</span>
          </button>
          <button onClick={load} className="ghost p-2 rounded-lg text-xs" title="Segarkan Data">
            🔄
          </button>
        </div>
      </div>

      {/* Mobile Order Cards */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="glass-panel rounded-2xl border border-white/10 p-6 text-center text-sm text-slate-400">
            Memuat data pesanan…
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="glass-panel rounded-2xl border border-white/10 p-6 text-center text-sm text-slate-400">
            Belum ada pesanan yang cocok.
          </div>
        ) : filteredOrders.map((o) => {
          const meta = getOrderMeta(o)
          const cleanPhone = meta.phone ? cleanPhoneForWa(meta.phone) : ''
          return (
            <article key={o.id} className="glass-panel rounded-2xl border border-white/10 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">
                    {new Date(o.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <h3 className="mt-1 text-sm font-bold text-white break-words">{o.customer}</h3>
                  {meta.phone && (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-400">{meta.phone}</span>
                      <a
                        href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Halo Kak ${o.customer}, kami dari tim PAIIZENN terkait pesanan edit video paket *${o.package_name}*...`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] font-bold text-emerald-400"
                      >💬 Chat WA</a>
                    </div>
                  )}
                </div>
                <span className="shrink-0 rounded-lg border border-cyan-500/20 bg-cyan-950/40 px-2.5 py-1 text-xs font-bold text-cyan-300">
                  {o.needs_confirmation ? 'Konfirmasi' : rp(o.total)}
                </span>
              </div>

              <div className="rounded-xl bg-white/[0.035] p-3">
                <p className="text-xs font-semibold text-slate-200">{o.package_name}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{o.qty}x item</p>
                {meta.addons.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {meta.addons.map((ad: any, idx: number) => (
                      <span key={idx} className="rounded-md border border-cyan-500/30 bg-cyan-950/80 px-1.5 py-0.5 text-[10px] text-cyan-300">
                        {ad.name || ad}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {getProofUrl(o) ? (
                  <button onClick={() => setSelectedProof(getProofUrl(o))} className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-left text-[11px] font-semibold text-emerald-300">
                    🧾 Lihat Bukti TF
                  </button>
                ) : (
                  <div className="rounded-lg border border-white/5 bg-white/[0.025] px-3 py-2 text-[11px] text-slate-500">Belum ada bukti TF</div>
                )}
                {o.ref_link ? (
                  <a href={o.ref_link.startsWith('http') ? o.ref_link : `https://${o.ref_link}`} target="_blank" rel="noreferrer" className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-[11px] font-semibold text-cyan-300">
                    🔗 Referensi Konsep
                  </a>
                ) : (
                  <div className="rounded-lg border border-white/5 bg-white/[0.025] px-3 py-2 text-[11px] text-slate-500">Belum ada link referensi</div>
                )}
                <button onClick={() => showOrderFiles(o)} className="rounded-lg border border-violet-500/25 bg-violet-500/10 px-3 py-2 text-left text-[11px] font-semibold text-violet-300">
                  🖼️ Foto / Video
                </button>
              </div>

              {o.notes && (
                <div className="rounded-xl border border-amber-500/15 bg-amber-950/15 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-amber-300">Arahan / Catatan Pelanggan</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200">{cleanOrderNotes(o.notes) || 'Tidak ada catatan tambahan.'}</p>
                </div>
              )}

              <button onClick={() => setSelectedOrder(o)} className="w-full rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-200">📋 Lihat Detail Pesanan</button>

              <div className="flex flex-wrap items-center gap-2">
                {meta.finalFile ? (
                  <>
                    <a href={meta.finalFile.startsWith('http') ? meta.finalFile : `https://${meta.finalFile}`} target="_blank" rel="noreferrer" className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-[11px] font-bold text-cyan-300">
                      🎬 Unduh Final
                    </a>
                    <button
                      onClick={() => {
                        setEditingDelivery({ id: o.id, customer: o.customer, packageName: o.package_name, phone: meta.phone, currentLink: meta.finalFile })
                        setInputDeliveryLink(meta.finalFile)
                      }}
                      className="rounded-lg border border-white/10 px-3 py-2 text-[11px] text-slate-300"
                    >Ganti Link</button>
                    {meta.phone && (
                      <button
                        onClick={() => {
                          const message = `Halo Kak ${o.customer}! 🎬\\n\\nPesanan edit video *${o.package_name}* Kakak telah SELESAI dikerjakan! 🎉\\n\\nLink unduhan file resolusi penuh:\\n${meta.finalFile}\\n\\nTerima kasih banyak telah mempercayakan project Anda kepada PAIIZENN! 🙏`
                          window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank')
                        }}
                        className="rounded-lg border border-emerald-500/20 px-3 py-2 text-[11px] font-semibold text-emerald-400"
                      >🔔 Notif WA</button>
                    )}
                  </>
                ) : (
                  <button
                    onClick={() => {
                      setEditingDelivery({ id: o.id, customer: o.customer, packageName: o.package_name, phone: meta.phone, currentLink: '' })
                      setInputDeliveryLink('')
                    }}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-semibold text-slate-200"
                  >+ Set Link Final</button>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                <label className="flex min-w-0 flex-1 items-center gap-2 text-[11px] text-slate-400">
                  Status
                  <select className="inp min-h-[36px] min-w-0 flex-1 text-xs" value={o.status} onChange={(e) => updateStatus(o.id, e.target.value)}>
                    <option value="baru">⏳ Baru</option>
                    <option value="diproses">⚙️ Diproses</option>
                    <option value="selesai">✅ Selesai</option>
                    <option value="dibatalkan">❌ Dibatalkan</option>
                  </select>
                </label>
                {role === 'owner' && (
                  <button onClick={() => deleteOrder(o.id)} className="rounded-lg border border-rose-500/20 px-3 py-2 text-[11px] font-semibold text-rose-400">
                    Hapus
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {/* Orders Table */}
      <div className="glass-panel rounded-xl border border-white/10 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="orders-table w-full min-w-[1640px] table-fixed border-separate border-spacing-0 text-xs">
            <colgroup>
              <col style={{ width: '130px' }} />
              <col style={{ width: '240px' }} />
              <col style={{ width: '190px' }} />
              <col style={{ width: '120px' }} />
              <col style={{ width: '170px' }} />
              <col style={{ width: '280px' }} />
              <col style={{ width: '220px' }} />
              <col style={{ width: '170px' }} />
              {role === 'owner' && <col style={{ width: '120px' }} />}
            </colgroup>
            <thead className="sticky top-0 z-10 bg-[#101827] text-left text-[10px] uppercase leading-snug text-slate-300 font-bold tracking-[0.08em] shadow-sm">
              <tr>
                <th className="px-4 py-3 align-middle">Tanggal</th>
                <th className="px-4 py-3 align-middle">Pelanggan &amp; WhatsApp</th>
                <th className="px-4 py-3 align-middle">Paket &amp; Jumlah</th>
                <th className="px-4 py-3 align-middle">Total Biaya</th>
                <th className="px-4 py-3 align-middle">Bukti Pembayaran (jika ada)</th>
                <th className="px-4 py-3 align-middle">Bahan, Referensi &amp; Arahan</th>
                <th className="px-4 py-3 align-middle">Hasil / File Final</th>
                <th className="px-4 py-3 align-middle">Status</th>
                {role === 'owner' && <th className="px-4 py-3 align-middle">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={role === 'owner' ? 9 : 8} className="p-8 text-center text-slate-400">
                    Memuat data pesanan dari database…
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={role === 'owner' ? 9 : 8} className="p-8 text-center text-slate-400">
                    Belum ada pesanan yang cocok dengan kriteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => {
                  const meta = getOrderMeta(o)
                  const cleanPhone = meta.phone ? cleanPhoneForWa(meta.phone) : ''
                  return (
                    <tr key={o.id} className="hover:bg-sky-400/[0.045] even:bg-white/[0.015] transition-colors align-middle">
                      <td className="px-4 py-3 align-middle text-xs text-slate-300 whitespace-nowrap">
                        {new Date(o.created_at).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      {/* Pelanggan & WA */}
                      <td className="px-4 py-3 align-middle font-bold text-white">
                        <div className="text-xs">{o.customer}</div>
                        {meta.phone ? (
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="font-mono text-xs text-slate-400 font-normal">
                              {meta.phone}
                            </span>
                            <a
                              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                                `Halo Kak ${o.customer}, kami dari tim PAIIZENN terkait pesanan edit video paket *${o.package_name}*...`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30 text-[10px] font-bold inline-flex items-center gap-1"
                              title="Chat WhatsApp Pelanggan"
                            >
                              <span>💬 Chat WA</span>
                            </a>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-normal block">
                            (No WA via form pesan)
                          </span>
                        )}
                      </td>

                      {/* Paket & Add-Ons */}
                      <td className="px-4 py-3 align-middle text-xs">
                        <div className="font-semibold text-slate-200">{o.package_name}</div>
                        <div className="text-slate-400">{o.qty}x item</div>
                        <div className="text-[10px] text-slate-500">Harga satuan: {o.unit_price == null ? 'Perlu konfirmasi' : rp(o.unit_price)}</div>
                        <button onClick={() => setSelectedOrder(o)} className="mt-2 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1.5 text-[10px] font-bold text-cyan-200">📋 Detail Pesanan</button>
                      </td>

                      {/* Total Biaya */}
                      <td className="px-4 py-3 align-middle font-bold text-cyan-400 whitespace-nowrap">
                        {o.needs_confirmation ? (
                          <span className="text-amber-400 text-xs">Perlu Konfirmasi</span>
                        ) : (
                          rp(o.total)
                        )}
                      </td>

                      {/* Bukti TF */}
                      <td className="px-4 py-3 align-middle text-xs">
                        {getProofUrl(o) ? (
                          <button
                            onClick={() => setSelectedProof(getProofUrl(o))}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 font-semibold flex items-center gap-1 whitespace-nowrap text-[11px]"
                          >
                            <span>🧾 Lihat Bukti</span>
                          </button>
                        ) : (
                          <span className="text-slate-500 text-[11px]">-</span>
                        )}
                      </td>

                      {/* Bahan Mentah */}
                      <td className="px-4 py-3 align-middle text-xs break-words leading-relaxed">
                        <button onClick={() => showOrderFiles(o)} className="mb-2 rounded-lg border border-violet-500/25 bg-violet-500/10 px-2 py-1 text-[11px] font-semibold text-violet-300">
                          🖼️ Foto / Video
                        </button>
                        {o.ref_link ? (
                          <a
                            href={o.ref_link.startsWith('http') ? o.ref_link : `https://${o.ref_link}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-cyan-400 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <span>🔗 Referensi Konsep</span>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-500">Tidak ada link referensi</span>
                        )}
                        {o.notes ? (
                          <p className="mt-2 max-w-[240px] whitespace-pre-wrap break-words text-[10px] leading-relaxed text-amber-200/90">{cleanOrderNotes(o.notes) || 'Tidak ada arahan tambahan.'}</p>
                        ) : (
                          <span className="mt-2 block text-[10px] text-slate-500">Tidak ada catatan tambahan</span>
                        )}
                      </td>

                      {/* Hasil / File Final */}
                      <td className="px-4 py-3 align-middle text-xs">
                        {meta.finalFile ? (
                          <div className="space-y-1.5">
                            <a
                              href={meta.finalFile.startsWith('http') ? meta.finalFile : `https://${meta.finalFile}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 font-semibold inline-flex items-center gap-1 text-[11px]"
                            >
                              <span>🎬 Unduh Final</span>
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                              </svg>
                            </a>

                            {meta.phone && (
                              <button
                                onClick={() => {
                                  const cleanNum = cleanPhoneForWa(meta.phone)
                                  const message = `Halo Kak ${o.customer}! 🎬\n\nPesanan edit video *${o.package_name}* Kakak telah SELESAI dikerjakan! 🎉\n\nLink unduhan file resolusi penuh:\n${meta.finalFile}\n\nTerima kasih banyak telah mempercayakan project Anda kepada PAIIZENN! 🙏`
                                  window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(message)}`, '_blank')
                                }}
                                className="block text-[10px] text-emerald-400 hover:underline font-bold"
                              >
                                🔔 Kirim Notif Selesai ke WA
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setEditingDelivery({
                                  id: o.id,
                                  customer: o.customer,
                                  packageName: o.package_name,
                                  phone: meta.phone,
                                  currentLink: meta.finalFile,
                                })
                                setInputDeliveryLink(meta.finalFile)
                              }}
                              className="text-[10px] text-slate-400 hover:text-white underline block"
                            >
                              Ganti Link
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingDelivery({
                                id: o.id,
                                customer: o.customer,
                                packageName: o.package_name,
                                phone: meta.phone,
                                currentLink: '',
                              })
                              setInputDeliveryLink('')
                            }}
                            className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-medium border border-white/10 flex items-center gap-1"
                          >
                            <span>+ Set Link Final</span>
                          </button>
                        )}
                      </td>

                      {/* Status Selector */}
                      <td className="px-4 py-3 align-middle">
                        <select
                          className="inp w-full max-w-[150px] text-xs py-2 px-2.5 min-h-[38px] font-medium"
                          value={o.status}
                          onChange={(e) => updateStatus(o.id, e.target.value)}
                        >
                          <option value="baru">⏳ Baru</option>
                          <option value="diproses">⚙️ Diproses</option>
                          <option value="selesai">✅ Selesai</option>
                          <option value="dibatalkan">❌ Dibatalkan</option>
                        </select>
                      </td>

                      {role === 'owner' && (
                        <td className="px-4 py-3 align-middle">
                          <button
                            onClick={() => deleteOrder(o.id)}
                            className="ghost w-full max-w-[92px] text-xs text-rose-400 hover:border-rose-400 px-3 py-2 min-h-[38px] rounded-lg"
                            title="Hapus Pesanan"
                          >
                            Hapus
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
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
          <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4" onClick={() => setSelectedOrder(null)}>
            <section className="glass-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-cyan-400/35 p-4 sm:p-6 text-slate-200 shadow-2xl" onClick={(event) => event.stopPropagation()}>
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
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-bold text-white">Pembayaran</p>
                  {proofUrl ? (
                    <button onClick={() => setSelectedProof(proofUrl)} className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-300">🧾 Lihat bukti pembayaran</button>
                  ) : (
                    <span className="text-[11px] text-slate-500">Belum ada bukti pembayaran</span>
                  )}
                </div>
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
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[.03] p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div><p className="text-xs font-bold text-white">Status pengerjaan</p><p className="mt-1 text-[11px] text-slate-400">Status saat ini: <b className="text-cyan-200">{statusLabel[detailStatus] || detailStatus}</b></p></div>
                    <select className="inp w-full sm:w-auto text-xs" value={detailStatus} onChange={(event) => { const status = event.target.value; setSelectedOrder({ ...selectedOrder, status }); updateStatus(selectedOrder.id, status) }}>
                      <option value="baru">⏳ Baru</option><option value="diproses">⚙️ Diproses</option><option value="selesai">✅ Selesai</option><option value="dibatalkan">❌ Dibatalkan</option>
                    </select>
                  </div>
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
