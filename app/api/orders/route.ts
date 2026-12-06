import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { rp, CONFIRM, formatSupabaseUrl } from '@/lib/db'

if (typeof globalThis !== 'undefined' && !globalThis.WebSocket) {
  // @ts-ignore
  globalThis.WebSocket = class WebSocket {}
}

const TRUSTED_ADDONS: Record<string, { name: string; price: number }> = {
  express_rush: { name: 'Pengerjaan Kilat Express (<12 Jam)', price: 5000 },
  custom_thumbnail: { name: 'Desain Cover / Thumbnail', price: 3000 },
  project_source: { name: 'File Mentahan Project', price: 5000 },
  unlimited_revisions: { name: 'Paket Revisi Tanpa Batas', price: 3000 },
}

const DEFAULT_WA_NUMBER = '6288242311963'
const DEFAULT_WA_TEMPLATE =
  'Halo admin paiizenn, saya {nama} ingin memesan {paket} x{jumlah}. Total: {total}. Link/referensi: {link}. Catatan: {catatan}'

export async function POST(req: Request) {
  let b: any
  try {
    b = await req.json()
  } catch {
    return NextResponse.json({ error: 'Data tidak valid' }, { status: 400 })
  }

  const customer = String(b.customer || '').trim().slice(0, 100)
  const customerPhone = String(b.customerPhone || b.customer_phone || '').trim().slice(0, 30)
  const link = String(b.link || '').trim().slice(0, 500)
  const notes = String(b.notes || '').trim().slice(0, 1000)
  const paymentProof = String(b.paymentProof || '').trim().slice(0, 500)
  const packageId = String(b.packageId || '').trim()
  const qty = Number(b.qty)

  // Array of addons: [{ id: 'express_rush', name: '...', price: 5000 }]
  const rawAddons = Array.isArray(b.addons) ? b.addons : []
  const addons = rawAddons
    .filter((a: any) => a && typeof a === 'object')
    .map((a: any) => {
      const trusted = TRUSTED_ADDONS[String(a.id || '')]
      return trusted ? { id: String(a.id), name: trusted.name, price: trusted.price } : null
    })
    .filter(Boolean) as Array<{ id: string; name: string; price: number }>

  if (!customer) {
    return NextResponse.json({ error: 'Nama wajib diisi' }, { status: 400 })
  }
  const normalizedPhone = customerPhone.replace(/[^0-9]/g, '')
  if (normalizedPhone.length < 9 || normalizedPhone.length > 15) {
    return NextResponse.json({ error: 'Nomor WhatsApp aktif wajib diisi (9–15 digit)' }, { status: 400 })
  }
  if (!packageId) {
    return NextResponse.json({ error: 'Paket wajib dipilih' }, { status: 400 })
  }
  if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
    return NextResponse.json({ error: 'Jumlah harus 1–100' }, { status: 400 })
  }
  if (link && !/^https?:\/\//i.test(link)) {
    return NextResponse.json({ error: 'Link harus diawali http:// atau https://' }, { status: 400 })
  }

  const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: 'Konfigurasi database server belum lengkap (.env.local belum diisi)' },
      { status: 500 }
    )
  }

  const db = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  })

  // Periksa apakah paket ada di database
  const { data: p, error: pErr } = await db
    .from('packages')
    .select('*')
    .eq('id', packageId)
    .eq('status', 'active')
    .maybeSingle()

  if (pErr || !p) {
    return NextResponse.json(
      { error: 'Paket tidak tersedia atau ID paket tidak valid' },
      { status: 400 }
    )
  }

  const addonsTotal = addons.reduce((sum, item) => sum + (Number(item.price) || 0), 0)
  const needs = p.price == null
  const total = needs ? null : (p.price * qty) + addonsTotal

  // Format catatan lengkap agar info nomor WA, add-ons, & bukti TF selalu tersimpan
  const noteParts: string[] = []
  if (notes) noteParts.push(notes)
  if (customerPhone) noteParts.push(`[No. WA: ${customerPhone}]`)
  if (addons.length > 0) {
    const addonsListStr = addons.map((a) => `${a.name} (+${rp(a.price)})`).join(', ')
    noteParts.push(`[Add-Ons: ${addonsListStr}]`)
  }
  if (paymentProof) {
    noteParts.push(`[Bukti TF: ${paymentProof}]`)
  }
  const formattedNotes = noteParts.length > 0 ? noteParts.join('\n\n') : null

  // Simpan pesanan dengan fallback adaptif (jika kolom baru belum dimigrasi di Supabase)
  let insErr: any = null
  const baseOrder = {
    customer,
    package_id: p.id,
    package_name: p.name,
    unit_price: p.price,
    qty,
    total,
    needs_confirmation: needs,
    ref_link: link || null,
    notes: formattedNotes,
  }

  // 1. Coba simpan dengan kolom lengkap
  const fullPayload: any = {
    ...baseOrder,
    customer_phone: customerPhone || null,
    addons: addons.length > 0 ? JSON.stringify(addons) : null,
    payment_proof: paymentProof || null,
  }

  const res1 = await db.from('orders').insert(fullPayload)
  if (res1.error) {
    // 2. Jika gagal karena kolom belum ada, simpan dengan payment_proof saja
    const partialPayload: any = {
      ...baseOrder,
      payment_proof: paymentProof || null,
    }
    const res2 = await db.from('orders').insert(partialPayload)
    if (res2.error) {
      // 3. Fallback murni ke skema awal dasar
      const res3 = await db.from('orders').insert(baseOrder)
      insErr = res3.error
    }
  }

  if (insErr) {
    return NextResponse.json(
      { error: 'Gagal menyimpan pesanan: ' + insErr.message },
      { status: 500 }
    )
  }

  const { data: s } = await db.from('settings').select('key,value')
  const c: Record<string, string> = Object.fromEntries(
    (s || []).map((r: any) => [r.key, r.value])
  )

  const waNumber = String(c.whatsapp || DEFAULT_WA_NUMBER).replace(/\D/g, '')
  const template = c.wa_template || DEFAULT_WA_TEMPLATE
  const totalText = needs ? CONFIRM : rp(total!)

  let m = template
    .replaceAll('{nama}', customer)
    .replaceAll('{paket}', p.name)
    .replaceAll('{jumlah}', String(qty))
    .replaceAll('{total}', totalText)
    .replaceAll('{link}', link || '-')
    .replaceAll('{catatan}', notes || '-')

  if (customerPhone) {
    m += `\n*No. WA:* ${customerPhone}`
  }

  if (addons.length > 0) {
    const addonsSummary = addons.map((a) => `• ${a.name}`).join('\n')
    m += `\n\n*Layanan Tambahan (Add-Ons):*\n${addonsSummary}`
  }

  if (paymentProof) {
    m += `\n\n*Bukti Transfer:* ${paymentProof}`
  }

  return NextResponse.json({
    url: `https://wa.me/${waNumber}?text=${encodeURIComponent(m)}`,
    order: {
      customer,
      packageName: p.name,
      qty,
      total,
      customerPhone,
      addons,
      paymentProof,
    },
  })
}
