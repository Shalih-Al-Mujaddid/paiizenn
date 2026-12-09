import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { formatSupabaseUrl } from '@/lib/db'

if (typeof globalThis !== 'undefined' && !globalThis.WebSocket) {
  // @ts-ignore
  globalThis.WebSocket = class WebSocket {}
}

export const dynamic = 'force-dynamic'

// Cek apakah admin pertama sudah pernah dibuat
export async function GET() {
  const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ hasAdmin: false, error: 'Kunci Supabase belum disetel' })
  }

  try {
    const db = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    })
    const { count, error } = await db
      .from('admins')
      .select('*', { count: 'exact', head: true })

    if (error) {
      return NextResponse.json({ hasAdmin: false, error: error.message })
    }

    return NextResponse.json({ hasAdmin: (count || 0) > 0 })
  } catch (err: any) {
    return NextResponse.json({ hasAdmin: false, error: err.message })
  }
}

// Inisialisasi Akun Admin Owner Pertama (hanya dapat dieksekusi sekali jika tabel admins masih kosong)
export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Data tidak valid' }, { status: 400 })
  }

  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '').trim()

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Format email tidak valid' }, { status: 400 })
  }
  if (!password || password.length < 6) {
    return NextResponse.json({ error: 'Password minimal 6 karakter' }, { status: 400 })
  }

  const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: 'Konfigurasi database server belum lengkap di .env' },
      { status: 500 }
    )
  }

  const db = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  })

  // 1. Cek keamanan: apakah sudah ada admin terdaftar?
  const { count, error: countErr } = await db
    .from('admins')
    .select('*', { count: 'exact', head: true })

  if (countErr) {
    return NextResponse.json(
      { error: 'Gagal memeriksa status admin: ' + countErr.message },
      { status: 500 }
    )
  }

  if (count && count > 0) {
    return NextResponse.json(
      { error: 'Akses ditolak: Admin utama sudah terdaftar di sistem. Silakan login menggunakan akun yang ada.' },
      { status: 403 }
    )
  }

  // 2. Buat akun user di Supabase Auth
  const { data: userData, error: userErr } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (userErr || !userData.user) {
    return NextResponse.json(
      { error: 'Gagal membuat user Supabase: ' + (userErr?.message || 'Error tidak diketahui') },
      { status: 400 }
    )
  }

  // 3. Masukkan user_id ke tabel admins dengan role 'owner'
  const { error: insErr } = await db.from('admins').insert({
    user_id: userData.user.id,
    role: 'owner',
  })

  if (insErr) {
    return NextResponse.json(
      { error: 'User terdaftar namun gagal memberikan role owner: ' + insErr.message },
      { status: 500 }
    )
  }

  return NextResponse.json({
    success: true,
    message: 'Selamat! Akun Admin Owner berhasil dibuat. Silakan login sekarang.',
  })
}

