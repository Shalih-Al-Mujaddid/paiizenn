import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Polyfill WebSocket untuk runtime Node.js < 22 agar Supabase Client tidak melempar WebSocket error
if (typeof globalThis !== 'undefined' && !globalThis.WebSocket) {
  // @ts-ignore
  globalThis.WebSocket = class WebSocket {}
}

export const formatSupabaseUrl = (url: string | undefined): string => {
  if (!url) return ''
  let cleaned = url.trim()
  if (cleaned.includes('supabase.com/dashboard/project/')) {
    const ref = cleaned.split('/project/')[1]?.split('/')[0]?.split('?')[0]
    if (ref) return `https://${ref}.supabase.co`
  }
  return cleaned
}

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseUrl = formatSupabaseUrl(rawUrl)
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('placeholder')
)

let clientInstance: SupabaseClient | null = null

export const anon = (): SupabaseClient => {
  if (clientInstance) return clientInstance

  const url = isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co'
  const key = isSupabaseConfigured ? supabaseAnonKey : 'placeholder'

  clientInstance = createClient(url, key, {
    auth: {
      persistSession: typeof window !== 'undefined',
      autoRefreshToken: typeof window !== 'undefined',
    },
  })
  return clientInstance
}

export const rp = (n: number | null | undefined): string => {
  if (n == null || isNaN(Number(n))) return '-'
  return 'Rp' + Number(n).toLocaleString('id-ID')
}

export const CONFIRM = 'Harga dikonfirmasi oleh admin'
