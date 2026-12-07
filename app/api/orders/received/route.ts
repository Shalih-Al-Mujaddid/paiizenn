import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { formatSupabaseUrl } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 })
  }

  const id = String(body.id || '').trim()
  const token = String(body.token || '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f]{64}$/i.test(token)) {
    return NextResponse.json({ error: 'Tautan konfirmasi tidak valid.' }, { status: 400 })
  }

  const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: 'Konfirmasi pesanan belum tersedia.' }, { status: 500 })
  }

  const expected = createHmac('sha256', serviceKey).update(id).digest()
  const supplied = Buffer.from(token, 'hex')
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return NextResponse.json({ error: 'Token konfirmasi tidak cocok.' }, { status: 403 })
  }

  try {
    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const { data: order, error: readError } = await db
      .from('orders')
      .select('id,status,notes,final_file_link')
      .eq('id', id)
      .maybeSingle()

    if (readError || !order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 })
    }
    if (order.status !== 'selesai' || !(order.final_file_link || /\[(?:File Final|Hasil Selesai|Download):\s*https?:\/\/[^\]]+\]/i.test(order.notes || ''))) {
      return NextResponse.json({ error: 'Pesanan belum selesai atau hasil belum tersedia.' }, { status: 409 })
    }

    const existing = String(order.notes || '')
    const alreadyReceived = /\[Diterima Pelanggan:\s*[^\]]+\]/i.test(existing)
    if (alreadyReceived) {
      return NextResponse.json({ success: true, alreadyReceived: true })
    }

    const receivedAt = new Date().toISOString()
    const nextNotes = existing.trim()
      ? existing.trim() + '\n[Diterima Pelanggan: ' + receivedAt + ']'
      : '[Diterima Pelanggan: ' + receivedAt + ']'

    const { error: updateError } = await db
      .from('orders')
      .update({ notes: nextNotes })
      .eq('id', id)

    if (updateError) {
      return NextResponse.json({ error: 'Gagal menyimpan konfirmasi penerimaan.' }, { status: 500 })
    }

    return NextResponse.json({ success: true, receivedAt })
  } catch {
    return NextResponse.json({ error: 'Terjadi kesalahan saat menyimpan konfirmasi.' }, { status: 500 })
  }
}
