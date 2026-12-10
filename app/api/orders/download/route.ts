import { createClient } from '@supabase/supabase-js'
import { createHmac, timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'
import { formatSupabaseUrl } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const orderId = String(body.orderId || '').trim()
    const downloadToken = String(body.downloadToken || '').trim()
    if (!/^[0-9a-f-]{36}$/i.test(orderId) || !/^[a-f0-9]{64}$/i.test(downloadToken)) {
      return NextResponse.json({ error: 'Data pelacakan tidak valid.' }, { status: 400 })
    }

    const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ error: 'Layanan unduhan belum dikonfigurasi.' }, { status: 500 })
    }

    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const { data: order, error } = await db.from('orders')
      .select('id, customer_phone, notes, status, payment_status, final_file_link')
      .eq('id', orderId)
      .maybeSingle()
    if (error) throw error
    if (!order) return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 })

    const expectedToken = createHmac('sha256', serviceKey).update(`paiizenn-download:${orderId}`).digest('hex')
    const supplied = Buffer.from(downloadToken, 'hex')
    const expected = Buffer.from(expectedToken, 'hex')
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return NextResponse.json({ error: 'Sesi unduhan tidak valid. Muat ulang status pesanan.' }, { status: 403 })
    }
    if (order.status !== 'selesai') {
      return NextResponse.json({ error: 'Pesanan belum selesai dikerjakan.' }, { status: 409 })
    }
    if (order.payment_status !== 'lunas') {
      return NextResponse.json({ error: 'Pembayaran belum dikonfirmasi lunas oleh admin.' }, { status: 402 })
    }
    if (!order.final_file_link || !/^https?:\/\//i.test(order.final_file_link)) {
      return NextResponse.json({ error: 'Link hasil belum tersedia. Hubungi admin.' }, { status: 404 })
    }

    return NextResponse.json({ url: order.final_file_link }, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate', Pragma: 'no-cache' },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Gagal menyiapkan unduhan.' }, { status: 500 })
  }
}
