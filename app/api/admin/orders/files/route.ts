import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { formatSupabaseUrl } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const orderId = String(searchParams.get('orderId') || '').trim()
  const authorization = req.headers.get('authorization') || ''
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''

  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !accessToken) {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 })
  }

  const supabaseUrl = formatSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: 'Penyimpanan belum dikonfigurasi.' }, { status: 500 })
  }

  try {
    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const { data: authData, error: authError } = await db.auth.getUser(accessToken)
    if (authError || !authData.user) {
      return NextResponse.json({ error: 'Sesi admin tidak valid. Silakan login kembali.' }, { status: 401 })
    }

    const { data: admin, error: adminError } = await db
      .from('admins')
      .select('role')
      .eq('user_id', authData.user.id)
      .maybeSingle()

    if (adminError || !admin) {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 })
    }

    const files: any[] = []
    const pageSize = 100
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await db.storage.from('order-uploads').list(orderId, {
        limit: pageSize,
        offset,
        sortBy: { column: 'name', order: 'asc' },
      })
      if (error) throw error
      const entries = (data || []).filter((item: any) => item.id && item.name)
      files.push(...entries)
      if (!data || data.length < pageSize) break
    }

    const signedFiles = await Promise.all(files.map(async (file: any) => {
      const path = `${orderId}/${file.name}`
      const [{ data, error }, { data: downloadData, error: downloadError }] = await Promise.all([
        db.storage.from('order-uploads').createSignedUrl(path, 60 * 60),
        db.storage.from('order-uploads').createSignedUrl(path, 60 * 60, { download: file.name }),
      ])
      return error || !data?.signedUrl || downloadError || !downloadData?.signedUrl ? null : {
        name: file.name,
        size: file.metadata?.size ?? null,
        contentType: file.metadata?.mimetype ?? null,
        createdAt: file.created_at ?? null,
        url: data.signedUrl,
        downloadUrl: downloadData.signedUrl,
      }
    }))

    return NextResponse.json({ files: signedFiles.filter(Boolean) }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Gagal memuat bahan pesanan.' }, { status: 500 })
  }
}
