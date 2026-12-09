import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { formatSupabaseUrl } from '@/lib/db'

if (typeof globalThis !== 'undefined' && !globalThis.WebSocket) {
  // @ts-ignore
  globalThis.WebSocket = class WebSocket {}
}

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const authorization = req.headers.get('authorization') || ''
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
    if (!token) {
      return NextResponse.json({ error: 'Sesi admin tidak ditemukan.' }, { status: 401 })
    }

    const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ error: 'Konfigurasi database server belum lengkap.' }, { status: 500 })
    }

    const db = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: userData, error: userError } = await db.auth.getUser(token)
    if (userError || !userData.user) {
      return NextResponse.json({ error: 'Sesi admin tidak valid. Silakan login kembali.' }, { status: 401 })
    }

    const { data: admin, error: adminError } = await db
      .from('admins')
      .select('role')
      .eq('user_id', userData.user.id)
      .maybeSingle()

    if (adminError || !admin?.role) {
      return NextResponse.json({ error: 'Akun ini tidak memiliki akses admin.' }, { status: 403 })
    }

    const formData = await req.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Pilih gambar QRIS terlebih dahulu.' }, { status: 400 })
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Format gambar harus JPG, PNG, atau WebP.' }, { status: 400 })
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran gambar maksimal 5 MB.' }, { status: 400 })
    }

    const { error: uploadError } = await db.storage
      .from('site-assets')
      .upload('qris/payment', Buffer.from(await file.arrayBuffer()), {
        contentType: file.type,
        cacheControl: '0',
        upsert: true,
      })

    if (uploadError) {
      return NextResponse.json({ error: 'Gagal menyimpan gambar QRIS: ' + uploadError.message }, { status: 500 })
    }

    const { data: publicData } = db.storage.from('site-assets').getPublicUrl('qris/payment')
    return NextResponse.json({
      success: true,
      url: `${publicData.publicUrl}?v=${Date.now()}`,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Terjadi kesalahan saat mengunggah QRIS.' },
      { status: 500 }
    )
  }
}
