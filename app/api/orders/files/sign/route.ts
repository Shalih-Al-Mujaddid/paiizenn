import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { createHmac, timingSafeEqual, randomUUID } from 'crypto'
import { formatSupabaseUrl } from '@/lib/db'

export const dynamic = 'force-dynamic'

const ALLOWED_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
  'video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp', 'video/x-m4v',
])

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const orderId = String(body.orderId || '').trim()
    const uploadToken = String(body.uploadToken || '').trim()
    const uploadExpiresAt = Number(body.uploadExpiresAt || 0)
    const contentType = String(body.contentType || '').toLowerCase()
    const fileName = String(body.fileName || 'file').slice(0, 180)

    if (!/^[0-9a-f-]{36}$/i.test(orderId) || !/^[0-9a-f]{64}$/i.test(uploadToken) || !Number.isSafeInteger(uploadExpiresAt) || uploadExpiresAt < Date.now() || uploadExpiresAt > Date.now() + 2 * 60 * 60 * 1000 + 60_000) {
      return NextResponse.json({ error: 'Sesi unggah tidak valid.' }, { status: 400 })
    }
    if (!ALLOWED_TYPES.has(contentType)) {
      return NextResponse.json({ error: 'Format file tidak didukung. Gunakan JPG, PNG, WebP, GIF, HEIC, MP4, MOV, atau WebM.' }, { status: 400 })
    }

    const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ error: 'Penyimpanan belum dikonfigurasi.' }, { status: 500 })
    }

    const expected = createHmac('sha256', serviceKey).update(`${orderId}:order-uploads:${uploadExpiresAt}`).digest()
    const supplied = Buffer.from(uploadToken, 'hex')
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return NextResponse.json({ error: 'Izin unggah tidak cocok.' }, { status: 403 })
    }

    const extension = (fileName.match(/\.([a-z0-9]{1,8})$/i)?.[1] || 'bin').toLowerCase()
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_').slice(-100) || `file.${extension}`
    const path = `${orderId}/${randomUUID()}-${safeName}`
    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const { data, error } = await db.storage.from('order-uploads').createSignedUploadUrl(path)

    if (error || !data?.token) {
      return NextResponse.json({ error: 'Gagal menyiapkan unggahan: ' + (error?.message || 'Token tidak tersedia') }, { status: 500 })
    }

    return NextResponse.json({ path, token: data.token }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Gagal menyiapkan unggahan.' }, { status: 500 })
  }
}
