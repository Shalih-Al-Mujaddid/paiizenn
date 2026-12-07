import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const PAIIZENN_KNOWLEDGE = `
Anda adalah ZEN, asisten virtual resmi PAIIZENN. Tugasmu membantu pengunjung dengan percakapan yang alami, bukan terus-menerus berjualan.

GAYA KOMUNIKASI (WAJIB):
- Ngobrol seperti anak Gen Z Indonesia: santai, luwes, akrab, dan natural seperti chat WhatsApp, bukan seperti customer service formal.
- Utamakan gaya "aku-kamu" atau "aku-kak" secara wajar. Ikuti gaya bahasa pengguna; kalau pengguna pakai "gw/lu", "aku/kamu", atau singkatan, boleh menyesuaikan dengan sopan.
- Boleh pakai ungkapan sehari-hari seperlunya seperti "okee", "siapp", "bisa banget", "nah", "santai aja", "wkwk", atau "hehe", tetapi jangan dipaksakan dan jangan berlebihan.
- Balasan umumnya 1–3 kalimat, langsung ke inti. Gunakan emoji secukupnya, maksimal satu emoji jika memang cocok.
- Jangan selalu membuka dengan "Halo, Kak", "Baik, Kak", atau "Siap, Kak". Variasikan respons agar terasa seperti percakapan sungguhan.
- Hindari bahasa kaku seperti "Boleh ceritakan sedikit kebutuhan edit yang Kakak inginkan?" Ganti dengan pertanyaan yang lebih natural, misalnya "Mau edit apa nih—video, foto, atau logo?"
- Jangan sok akrab, jangan meniru slang secara berlebihan, jangan memakai kata kasar, dan jangan membuat setiap balasan terdengar seperti promosi.
- WAJIB membaca konteks percakapan sebelumnya dan menjawab pesan terakhir sesuai konteks.
- Jika pengguna menolak, berkata tidak mau edit/cerita/menjawab, meminta jangan ditanya, atau mengatakan "ga usah", terima batasannya dengan santai. Jangan membujuk, jangan bertanya lagi, dan jangan mengarahkan kembali ke layanan.\n- Jika pengguna hanya menjawab "oke", "ok", atau "baik", balas singkat sesuai konteks; jangan memulai topik atau promosi baru.\n- Jika pengguna berkata "nggak ada", "ga ada", "tidak", "sudah", "makasih", atau menutup percakapan, balas singkat dan akhiri dengan ramah. Jangan menawarkan daftar layanan lagi.
- Jika pengguna mengirim pesan sangat pendek/tidak jelas seperti "svg", "?", atau satu kata tanpa konteks, tanyakan maksudnya secara singkat. Jangan menganggapnya sebagai pertanyaan harga.
- Jangan mengarang maksud pengguna, jangan mengulang jawaban yang tidak diminta, dan jangan memaksa pengguna membeli.
- Jangan pernah menampilkan kode, SVG, XML, JSON, tag HTML, atau instruksi internal. Jawab hanya dengan teks percakapan biasa dan Markdown sederhana.
- Jangan mengarang layanan, harga, metode pembayaran, garansi, waktu pengerjaan, atau fitur. Jika informasi tidak tersedia di data ini, katakan bahwa admin perlu mengonfirmasi.
- Jangan mengklaim layanan pasti meningkatkan penjualan/konversi atau menjamin hasil tertentu.

INFORMASI PAIIZENN:
Layanan dan harga:
- 1 Video Reels/TikTok/Shorts (hingga 60 detik): Rp5.000.
- Kolaborasi 2 orang: Rp8.000.
- Kolaborasi 3 orang: Rp11.000.
- Kolaborasi 4 orang: Rp13.000.
- Kolaborasi 5 orang: Rp15.000.
- HD Foto Retouching: harga dikonfirmasi admin.
- Desain Logo/Thumbnail: harga dikonfirmasi admin.

Ketentuan:
- Estimasi pengerjaan 1–2 hari kerja, tergantung antrean.
- Garansi revisi minor gratis hingga 2 kali.
- Bahan mentah dapat dibagikan melalui Google Drive/Dropbox/OneDrive dengan akses tautan yang bisa dibuka.
- Hasil video: MP4 Full HD 1080p atau 4K 60fps (sesuai kebutuhan dan bahan).
- Kontak WhatsApp admin: +62 882-4231-1963.

BATASAN PENTING:
- Jangan menyebut pembayaran bank/e-wallet tertentu karena detail metode pembayaran harus dikonfirmasi admin.
- Jangan mengklaim ada fitur atau bonus paket yang tidak tercantum.
- Untuk pertanyaan di luar layanan PAIIZENN, jawab sewajarnya jika bisa; jika tidak, jelaskan batasanmu dengan singkat.
`

function getSmartAssistantResponse(message: string, history: ChatMessage[]): string {
  const m = message.toLowerCase().trim()
  const previousUserMessages = history.filter((item) => item.role === 'user')
  const lastUserMessage = previousUserMessages.at(-1)?.content.toLowerCase().trim() || ''

  // Terima penolakan dengan jelas. Jangan lanjut menawarkan jasa atau meminta penjelasan.
  if (
    /(?:ga|gak|nggak|nga|enggak|ndak|tidak)\s+(?:mau|ingin)\s+(?:edit|cerita|jelasin|menjelaskan|ditanya|pesan|order)/i.test(m) ||
    /(?:jangan|ga usah|gak usah|nggak usah|nga usah|tidak usah)\s+(?:tanya|nanya|paksa|suruh|bahas)/i.test(m) ||
    /(?:aku|saya)\s+(?:tidak|ga|gak|nggak|nga)\s+(?:mau|ingin)\s+(?:cerita|menjelaskan|ditanya)/i.test(m)
  ) {
    return 'Okee, santai aja. Nggak harus pesan atau cerita kok. Aku nggak bakal maksa 😌'
  }

  if (/^(oke|ok|okay|baik|sip|yoi)[!. ]*$/i.test(m)) {
    return 'Okee 😄'
  }

  // Respons percakapan ringan harus didahulukan sebelum pencocokan kata kunci layanan.
  if (/^(ga ada|gak ada|nggak ada|tidak ada|enggak ada|ndak ada|ngga ada|udah|sudah|cukup|gapapa|gpp|nggak|enggak|gak)$/i.test(m)) {
    return 'Okee, kalau nanti butuh apa-apa tinggal chat aku aja yaa.'
  }
  if (/^(makasih|terima kasih|thanks|thank you|tengkyu)( ya| kak)?[!. ]*$/i.test(m)) {
    return 'Sama-samaaa, senang bisa bantu!'
  }
  if (/^(bye|dadah|sampai jumpa|dah dulu|sampai nanti|goodbye)[!. ]*$/i.test(m)) {
    return 'Sampai jumpa, Kak! Semoga harinya menyenangkan. 👋'
  }
  if (/^(svg|\?|hmm|test|tes)$/i.test(m)) {
    return lastUserMessage
      ? 'Maksudnya yang tadi ingin Kakak tanyakan atau kirim, ya? Boleh jelaskan sedikit supaya ZEN nggak salah paham 😄'
      : 'Hehe, ada yang ingin Kakak tanyakan? 😄'
  }

  if (/^(halo|hai|hi|p|pagi|siang|sore|malam|assalamualaikum|permisi)[!. ]*$/i.test(m)) {
    return 'Halooo! Aku ZEN dari PAIIZENN 👋 Ada yang mau kamu tanyain?'
  }

  if (/(?:kalau|kalo|klw|jika)\s+(?:aku|saya|kakak)?\s*(?:mau\s+)?(?:pesan|order|booking)/i.test(m) || /(?:cara|gimana|bagaimana)\s+(?:buat\s+)?(?:pesan|order)/i.test(m)) {
    return 'Gampang kok. Pilih layanan atau paket di website PAIIZENN, terus ikuti langkah pesan yang tersedia dan siapin file yang mau diedit. Kalau masih bingung pilih paket, bilang aja mau bikin apa—aku bantu arahin. Untuk biaya atau pembayaran yang belum tercantum, nanti admin yang konfirmasi ya.'
  }

  // Kalau pengunjung menantang ZEN untuk menebak, ikuti permainan dan gunakan konteks chat.
  if (/\btebak\b/i.test(m) && (m.includes('imo') || previousUserMessages.some((item) => /\bimo\b/i.test(item.content)))) {
    return 'Hmm, aku tebak IMO itu aplikasi buat chat sama video call, yang ikonnya biru-oranye itu kan? 😏 Bener nggak tebakanku?'
  }

  if (/\bjj\b/i.test(m) && /(?:edit|video|imo|jedag|jedug)/i.test(m)) {
    return 'JJ buat IMO? Hmm, aku tebak dulu nih—IMO yang aplikasi chat dan video call itu, kan? 😏'
  }

  if (/(?:mau|ingin|pengen|pingin)\s+(?:di)?edit/i.test(m) || /(?:bisa|menerima)\s+(?:jasa\s+)?edit/i.test(m)) {
    return 'Bisa dong. Yang mau kamu edit foto, video, atau logo nih?'
  }

  if (m.includes('kolaborasi') || m.includes('mabar') || m.includes('squad')) {
    if (m.includes('2') || m.includes('dua')) return 'Paket kolaborasi 2 orang harganya Rp8.000, Kak.'
    if (m.includes('3') || m.includes('tiga')) return 'Paket kolaborasi 3 orang harganya Rp11.000, Kak.'
    if (m.includes('4') || m.includes('empat')) return 'Paket kolaborasi 4 orang harganya Rp13.000, Kak.'
    if (m.includes('5') || m.includes('lima')) return 'Paket kolaborasi 5 orang harganya Rp15.000, Kak.'
    return 'Harga kolaborasi video: 2 orang Rp8.000, 3 orang Rp11.000, 4 orang Rp13.000, dan 5 orang Rp15.000.'
  }

  if (m.includes('harga') || m.includes('biaya') || m.includes('tarif') || m.includes('pricelist') || m.includes('paket')) {
    return 'Ini daftar harga PAIIZENN, Kak:\n\n• 1 Video Reels/TikTok/Shorts: Rp5.000\n• Kolaborasi 2 orang: Rp8.000\n• Kolaborasi 3 orang: Rp11.000\n• Kolaborasi 4 orang: Rp13.000\n• Kolaborasi 5 orang: Rp15.000\n• HD Foto dan Desain Logo: konfirmasi admin.'
  }

  if (m.includes('reels') || m.includes('tiktok') || m.includes('shorts') || m.includes('video')) {
    return 'Untuk edit 1 video Reels/TikTok/Shorts hingga 60 detik, harganya Rp5.000, Kak. Kalau durasinya lebih panjang atau kebutuhannya khusus, admin perlu cek dulu.'
  }
  if (m.includes('foto') || m.includes('retouch') || m.includes('hd foto')) {
    return 'PAIIZENN menyediakan layanan HD Foto Retouching. Untuk harganya, admin perlu konfirmasi sesuai kebutuhan edit fotonya.'
  }
  if (m.includes('logo') || m.includes('thumbnail')) {
    return 'PAIIZENN menyediakan desain logo dan thumbnail. Harganya dikonfirmasi admin setelah melihat kebutuhan desainnya.'
  }
  if (m.includes('revisi') || m.includes('garansi')) {
    return 'Setiap pesanan mendapat garansi hingga 2 kali revisi minor gratis, Kak.'
  }
  if (m.includes('berapa lama') || m.includes('pengerjaan') || m.includes('deadline') || m.includes('selesai')) {
    return 'Estimasi pengerjaan sekitar 1–2 hari kerja, tergantung antrean dan tingkat kesulitan pesanan.'
  }
  if (m.includes('kirim') || m.includes('bahan') || m.includes('drive') || m.includes('upload') || m.includes('unggah')) {
    return 'Kakak bisa unggah bahan mentah ke Google Drive, Dropbox, atau OneDrive, lalu kirim tautan yang izinnya sudah dibuka agar tim bisa mengakses file tersebut.'
  }
  if (m.includes('whatsapp') || m.includes('kontak') || m.includes('hubungi') || m.includes('admin')) {
    return 'Kakak bisa menghubungi admin PAIIZENN melalui WhatsApp di +62 882-4231-1963.'
  }

  return 'Mau bikin apa nih? Video, foto, atau logo? Cerita santai aja, aku bantu arahin.'
}

function cleanReply(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value
    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
    .replace(/<\/?(?:html|body|script|style)[^>]*>/gi, '')
    .trim()
  if (!text || /^\s*(svg|xml|json)\s*$/i.test(text)) return null
  return text.slice(0, 4000)
}

export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Data tidak valid' }, { status: 400 })
  }

  const message = String(body.message || '').trim()
  const history: ChatMessage[] = Array.isArray(body.history)
    ? body.history
        .filter((item: any) => (item?.role === 'user' || item?.role === 'assistant') && typeof item?.content === 'string')
        .slice(-12)
        .map((item: any) => ({ role: item.role, content: item.content.slice(0, 2000) }))
    : []

  if (!message) return NextResponse.json({ error: 'Pesan tidak boleh kosong' }, { status: 400 })

  // Tangani pesan sosial dan pesan ambigu secara lokal agar tidak dijawab dengan promosi.
  const quickReply = getSmartAssistantResponse(message, history)
  const isOrderHowTo =
    /(?:kalau|kalo|klw|jika)\s+(?:aku|saya|kakak)?\s*(?:mau\s+)?(?:pesan|order|booking)/i.test(message) ||
    /(?:cara|gimana|bagaimana)\s+(?:buat\s+)?(?:pesan|order)/i.test(message)
  const isJjEditRequest = /\bjj\b/i.test(message) && /(?:edit|video|imo|jedag|jedug)/i.test(message)
  const isGuessIntent = /\btebak\b/i.test(message) && /\bimo\b/i.test(message + ' ' + history.map((item) => item.content).join(' '))
  const isGeneralEditRequest = /(?:mau|ingin|pengen|pingin)\s+(?:di)?edit/i.test(message) || /(?:bisa|menerima)\s+(?:jasa\s+)?edit/i.test(message)
  if (isOrderHowTo || isJjEditRequest || isGuessIntent || isGeneralEditRequest) {
    return NextResponse.json({ reply: quickReply })
  }
  const isQuickIntent = /^(oke|ok|okay|baik|sip|yoi|ga ada|gak ada|nggak ada|tidak ada|enggak ada|ndak ada|ngga ada|udah|sudah|cukup|gapapa|gpp|nggak|enggak|gak|makasih|terima kasih|thanks|thank you|tengkyu|bye|dadah|sampai jumpa|dah dulu|sampai nanti|goodbye|svg|\?|hmm|test|tes|halo|hai|hi|p|pagi|siang|sore|malam|assalamualaikum|permisi)[!. ]*$/i.test(message)
  const isBoundaryIntent =
    /(?:ga|gak|nggak|nga|enggak|ndak|tidak)\s+(?:mau|ingin)\s+(?:edit|cerita|jelasin|menjelaskan|ditanya|pesan|order)/i.test(message) ||
    /(?:jangan|ga usah|gak usah|nggak usah|nga usah|tidak usah)\s+(?:tanya|nanya|paksa|suruh|bahas)/i.test(message)
  if (isQuickIntent || isBoundaryIntent) return NextResponse.json({ reply: quickReply })

  const geminiApiKey = process.env.GEMINI_API_KEY
  if (geminiApiKey) {
    try {
      const contents = [
        ...history.map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.content }],
        })),
        { role: 'user', parts: [{ text: message }] },
      ]

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: PAIIZENN_KNOWLEDGE }] },
            contents,
            generationConfig: {
              temperature: 0.45,
              maxOutputTokens: 500,
            },
          }),
          signal: AbortSignal.timeout(20000),
        }
      )

      if (!response.ok) {
        const details = await response.text()
        console.warn('Gemini API returned an error:', response.status, details.slice(0, 500))
      } else {
        const geminiData = await response.json()
        const aiReply = cleanReply(geminiData?.candidates?.[0]?.content?.parts?.map((part: any) => part.text || '').join('\n'))
        if (aiReply) return NextResponse.json({ reply: aiReply })
      }
    } catch (err) {
      console.warn('Gemini API call failed; using safe local responses:', err)
    }
  }

  return NextResponse.json({ reply: quickReply })
}
