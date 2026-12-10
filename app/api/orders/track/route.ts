import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { formatSupabaseUrl } from '@/lib/db'
import { createHmac } from 'crypto'

if (typeof globalThis !== 'undefined' && !globalThis.WebSocket) {
  // @ts-ignore
  globalThis.WebSocket = class WebSocket {}
}

export const dynamic = 'force-dynamic'

function enrichOrder(o: any) {
  let customerPhone = o.customer_phone || ''
  let finalFileLink = o.final_file_link || ''
  let addons = o.addons || []

  if (typeof addons === 'string') {
    try {
      addons = JSON.parse(addons)
    } catch {
      addons = []
    }
  }

  if (typeof o.notes === 'string') {
    if (!customerPhone) {
      const m = o.notes.match(/\[No\. WA:\s*([^\]]+)\]/i)
      if (m) customerPhone = m[1].trim()
    }
    if (!finalFileLink) {
      const m = o.notes.match(/\[(?:File Final|Hasil Selesai|Download):\s*(https?:\/\/[^\]]+)\]/i)
      if (m) finalFileLink = m[1].trim()
    }
    if (addons.length === 0) {
      const m = o.notes.match(/\[Add-Ons:\s*([^\]]+)\]/i)
      if (m) {
        addons = m[1].split(',').map((s: string) => ({ name: s.trim() }))
      }
    }
  }

  const customerReceived = typeof o.notes === 'string' && /\[Diterima Pelanggan:\s*[^\]]+\]/i.test(o.notes)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  const receiptToken = !customerReceived && serviceKey
    ? createHmac('sha256', serviceKey).update(String(o.id)).digest('hex')
    : null

  return {
    id: o.id,
    customer: o.customer,
    package_name: o.package_name,
    qty: o.qty,
    total: o.total,
    needs_confirmation: o.needs_confirmation,
    status: o.status,
    created_at: o.created_at,
    customer_phone: customerPhone,
    final_file_link: finalFileLink,
    addons,
    customer_received: customerReceived,
    receiptToken,
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = String(searchParams.get('q') || '').trim()

  if (!q || q.length < 2) {
    return NextResponse.json(
      { error: 'Masukkan minimal 2 karakter nama untuk melacak pesanan.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: 'Fitur pelacakan belum siap (konfigurasi database belum diisi)' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  try {
    const db = createClient(supabaseUrl, serviceKey, {
      // Pastikan query API selalu membaca status terbaru dari Supabase,
      // tanpa Next.js Data Cache atau cache fetch perantara.
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
      },
      auth: { persistSession: false },
    })

    // Ambil hanya kolom yang dipakai tracker dan jalankan query QRIS paralel.
    const [ordersResult, qrisResult] = await Promise.all([
      db
        .from('orders')
        .select('id, customer, package_name, qty, total, needs_confirmation, status, created_at, customer_phone, final_file_link, addons, notes')
        .ilike('customer', `%${q}%`)
        .order('created_at', { ascending: false })
        .limit(6),
      db
        .from('settings')
        .select('key,value')
        .in('key', ['qris_image', 'whatsapp']),
    ])

    const { data, error } = ordersResult
    if (error) {
      const cleanMsg =
        typeof error.message === 'string' && error.message.startsWith('<!DOCTYPE')
          ? 'Gagal terhubung ke database. Periksa konfigurasi Supabase.'
          : error.message
      return NextResponse.json({ error: cleanMsg }, { status: 500 })
    }

    const enriched = (data || []).map(enrichOrder)
    const settings = Object.fromEntries((qrisResult.data || []).map((row: any) => [row.key, row.value]))
    const qrisImage = settings.qris_image || ''
    const whatsapp = settings.whatsapp || ''

    return NextResponse.json(
      { orders: enriched, qrisImage, whatsapp },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0', Pragma: 'no-cache', Expires: '0' } }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Terjadi kesalahan sistem' },
      { status: 500 }
    )
  }
}
