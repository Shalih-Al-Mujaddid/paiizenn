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
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'Tidak ada file yang diunggah' }, { status: 400 })
    }

    // Validasi ukuran (maksimal 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran file maksimal 5MB' }, { status: 400 })
    }

    // Validasi tipe file
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'application/pdf']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Format file tidak didukung. Harap unggah gambar (JPG, PNG, WebP) atau PDF.' },
        { status: 400 }
      )
    }

    const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: 'Konfigurasi database server belum lengkap' },
        { status: 500 }
      )
    }

    const db = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    })

    const ext = file.name.split('.').pop() || 'jpg'
    const fileName = `tf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const { error: uploadErr } = await db.storage
      .from('receipts')
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: true,
      })

    if (uploadErr) {
      return NextResponse.json(
        { error: 'Gagal mengunggah bukti transfer: ' + uploadErr.message },
        { status: 500 }
      )
    }

    const { data: pubData } = db.storage.from('receipts').getPublicUrl(fileName)

    return NextResponse.json({
      success: true,
      url: pubData.publicUrl,
      fileName,
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Terjadi kesalahan sistem saat unggah file' },
      { status: 500 }
    )
  }
}

