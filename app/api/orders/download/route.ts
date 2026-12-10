import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { formatSupabaseUrl } from '@/lib/db'

export const dynamic = 'force-dynamic'

function normalizePhone(value: string) {
  return value.replace(/\D/g, '').replace(/^0/, '62')
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const orderId = String(body.orderId || '').trim()
    const customerPhone = String(body.customerPhone || '').trim()
    if (!/^[0-9a-f-]{36}$/i.test(orderId) || normalizePhone(customerPhone).length < 8) {
      return NextResponse.json({ error: 'Data pelacakan tidak valid.' }, { status: 400 })
    }

    const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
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

    let savedPhone = String(order.customer_phone || '')
    if (!savedPhone && typeof order.notes === 'string') {
      const match = order.notes.match(/\[No\. WA:\s*([^\]]+)\]/i)
      if (match) savedPhone = match[1].trim()
    }
    if (!savedPhone || normalizePhone(savedPhone) !== normalizePhone(customerPhone)) {
      return NextResponse.json({ error: 'Nomor WhatsApp tidak cocok dengan pesanan.' }, { status: 403 })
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
