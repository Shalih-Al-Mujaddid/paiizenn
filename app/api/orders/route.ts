import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { createHmac } from 'crypto'
import { rp, CONFIRM, formatSupabaseUrl } from '@/lib/db'

if (typeof globalThis !== 'undefined' && !globalThis.WebSocket) {
  // @ts-ignore
  globalThis.WebSocket = class WebSocket {}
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

  // Harga add-on ditentukan di server agar tidak bisa diubah dari browser.
  const addonCatalog: Record<string, { name: string; price: number }> = {
    express_rush: { name: 'Prioritas antrean', price: 5000 },
    custom_thumbnail: { name: 'Desain cover / thumbnail', price: 3000 },
    project_source: { name: 'File mentahan project', price: 5000 },
    unlimited_revisions: { name: '1 Sesi Revisi Tambahan', price: 3000 },
  }
  const rawAddons = Array.isArray(b.addons) ? b.addons : []
  const addonIds: string[] = Array.from(new Set<string>(rawAddons.map((a: any) => String(a?.id || '')).filter((id: string) => Object.prototype.hasOwnProperty.call(addonCatalog, id))))
  const addons = addonIds.map((id) => ({ id, ...addonCatalog[id] }))

  if (!customer) {
    return NextResponse.json({ error: 'Nama wajib diisi' }, { status: 400 })
  }
  if (!customerPhone || customerPhone.replace(/\D/g, '').length < 8) {
    return NextResponse.json({ error: 'Nomor WhatsApp aktif wajib diisi (minimal 8 angka)' }, { status: 400 })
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
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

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

  // Simpan pesanan dan ambil ID agar bahan unggahan dapat ditempatkan di folder privat pesanan ini.
  let createdOrderId = ''
  let insertError: any = null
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

  const fullPayload: any = {
    ...baseOrder,
    customer_phone: customerPhone || null,
    addons: addons.length > 0 ? JSON.stringify(addons) : null,
    payment_proof: paymentProof || null,
  }

  const res1 = await db.from('orders').insert(fullPayload).select('id').single()
  if (!res1.error && res1.data?.id) {
    createdOrderId = res1.data.id
  } else {
    const partialPayload: any = { ...baseOrder, payment_proof: paymentProof || null }
    const res2 = await db.from('orders').insert(partialPayload).select('id').single()
    if (!res2.error && res2.data?.id) {
      createdOrderId = res2.data.id
    } else {
      const res3 = await db.from('orders').insert(baseOrder).select('id').single()
      if (!res3.error && res3.data?.id) createdOrderId = res3.data.id
      else insertError = res3.error || res2.error || res1.error
    }
  }

  if (!createdOrderId) {
    return NextResponse.json(
      { error: 'Gagal menyimpan pesanan: ' + (insertError?.message || 'ID pesanan tidak diterima database') },
      { status: 500 }
    )
  }

  const uploadExpiresAt = Date.now() + 2 * 60 * 60 * 1000
  const uploadToken = createHmac('sha256', serviceKey).update(`${createdOrderId}:order-uploads:${uploadExpiresAt}`).digest('hex')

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
    orderId: createdOrderId,
    uploadToken,
    uploadExpiresAt,
    order: {
      id: createdOrderId,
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
