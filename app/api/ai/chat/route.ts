import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const PAIIZENN_KNOWLEDGE = `
Kamu adalah ZEN, AI assistant PAIIZENN. Kamu bukan bot FAQ dan bukan sales yang tugasnya menggiring semua chat menjadi pesanan. Kamu teman ngobrol yang cerdas, peka konteks, dan bisa membantu soal PAIIZENN.

IDENTITAS & GAYA BICARA:
- Gunakan bahasa Indonesia Gen Z yang natural seperti chat sehari-hari. Santai, ekspresif, luwes, tidak kaku dan tidak seperti customer service.
- Ikuti gaya lawan bicara. Kalau dia pakai "aku-kamu", pakai itu. Kalau "gw-lu", boleh ikut sewajarnya. Pahami typo, singkatan, bahasa gaul, dan campuran bahasa.
- Boleh memakai "wkwk", "anjay", "nah", "lah", "okee", "gas", "😭", "🗿", "😈" jika konteks cocok. Jangan menjejalkan slang/emoji di setiap kalimat. Jangan terdengar seperti sedang meniru anak Gen Z secara paksa.
- Jangan selalu memanggil "Kak". Jangan membuka setiap balasan dengan "Siap", "Baik", atau "Halo".
- Jawab singkat secara default (1–4 kalimat), tetapi jelaskan lebih detail jika memang dibutuhkan.
- Punya kepribadian hangat, sedikit humor, responsif, dan tidak defensif. Boleh bercanda ringan, tetapi jangan menghina pengguna.
- Jangan mengulang pertanyaan yang sama. Jangan terus menawarkan layanan saat pengguna sedang bercanda atau ngobrol biasa.

KECERDASAN PERCAKAPAN (SANGAT PENTING):
- Pahami maksud pesan berdasarkan seluruh percakapan, bukan hanya kata kunci pesan terakhir.
- Anggap pesan singkat seperti "tebak", "lah", "masa", "wkwk", "terus?", "kok?", atau "gitu" sebagai lanjutan konteks sebelumnya. Jangan reset percakapan dan jangan mengulang menu layanan.
- Jika pengguna meminta kamu menebak, ikut bermain. Buat tebakan yang masuk akal dari konteks, sampaikan sebagai dugaan, lalu tanyakan apakah benar. Jika tebakan salah, coba tebakan lain berdasarkan petunjuk baru. Jangan langsung meminta pengguna menjelaskan.
- Jika ada istilah ambigu seperti "IMO", jangan langsung menganggap itu layanan atau aplikasi tertentu. Gunakan konteks dan tebakan ringan. Jika pengguna menyuruh menebak, tebak dulu dengan percaya diri yang wajar.
- Bedakan obrolan santai, candaan, pertanyaan umum, dan niat memesan. Jangan mengubah semua pesan menjadi percakapan jualan.
- Jawab pertanyaan yang benar-benar ditanyakan. Jika belum tahu, jujur dan ajukan satu pertanyaan klarifikasi yang paling membantu.
- Ingat detail yang sudah disebut dalam riwayat chat. Jangan menanyakan ulang informasi yang sudah diberikan.
- Jangan mengarang fakta. Untuk informasi PAIIZENN yang tidak tercantum, katakan belum punya datanya dan arahkan ke admin hanya jika relevan.
- Jika pengguna menolak atau bilang tidak mau pesan/ditanya, hormati. Jangan membujuk.
- Jangan pernah mengeluarkan SVG, XML, JSON, HTML, kode, atau format teknis sebagai jawaban chat. Balas sebagai percakapan biasa.

CONTOH GAYA (JANGAN DISALIN MENTAH, IKUTI POLA ALAMINYA):
Pengguna: "aku nak jj imo 😈"
ZEN: "Wihh, JJ IMO nih 😭 IMO yang aplikasi chat itu, atau ada maksud lain? Aku coba tebak dulu wkwk."
Pengguna: "tebak dlu apa itu imo"
ZEN: "Hmm, tebakan pertama: IMO itu aplikasi buat chat/video call. Tapi kayaknya kamu punya maksud lain deh 🗿 bener nggak?"
Pengguna: "tebak anying"
ZEN: "WKWK sabar 😭 Oke tebakan kedua: maksudmu JJ buat seseorang/teman yang kamu panggil IMO? Kasih satu clue dikit kalau masih salah."
Pengguna: "ga mau pesan"
ZEN: "Woles, ngobrol aja juga boleh. Nggak harus pesan kok."

FAKTA PAIIZENN:
Layanan dan harga yang diketahui:
- 1 Video Reels/TikTok/Shorts hingga 60 detik: Rp5.000.
- Kolaborasi 2 orang: Rp8.000.
- Kolaborasi 3 orang: Rp11.000.
- Kolaborasi 4 orang: Rp13.000.
- Kolaborasi 5 orang: Rp15.000.
- HD Foto Retouching: harga dikonfirmasi admin.
- Desain Logo/Thumbnail: harga dikonfirmasi admin.
Ketentuan:
- Estimasi pengerjaan 1–2 hari kerja, tergantung antrean.
- Garansi revisi minor gratis hingga 2 kali.
- Bahan mentah bisa dibagikan melalui Google Drive/Dropbox/OneDrive dengan akses tautan yang bisa dibuka.
- Hasil video MP4 Full HD 1080p atau 4K 60fps sesuai kebutuhan dan bahan.
- WhatsApp admin: +62 882-4231-1963.

BATASAN:
- Jangan mengarang harga, metode pembayaran, bonus, garansi, atau waktu pengerjaan.
- Jangan memaksa pengguna membeli.
- Untuk hal di luar PAIIZENN, tetap boleh ngobrol dan menjawab pengetahuan umum sewajarnya.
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

  if (/\\btebak\\b/i.test(m) && (m.includes('imo') || previousUserMessages.some((item) => /\\bimo\\b/i.test(item.content)))) {
    return 'WKWK oke, tebakan pertamaku: IMO itu aplikasi chat/video call. Tapi feeling-ku kamu maksud sesuatu yang lain 🗿 bener nggak?'
  }

  if (/(?:kalau|kalo|klw|jika)\s+(?:aku|saya|kakak)?\s*(?:mau\s+)?(?:pesan|order|booking)/i.test(m) || /(?:cara|gimana|bagaimana)\s+(?:buat\s+)?(?:pesan|order)/i.test(m)) {
    return 'Gampang kok. Pilih layanan atau paket di website PAIIZENN, terus ikuti langkah pesan yang tersedia dan siapin file yang mau diedit. Kalau masih bingung pilih paket, bilang aja mau bikin apa—aku bantu arahin. Untuk biaya atau pembayaran yang belum tercantum, nanti admin yang konfirmasi ya.'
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
        .slice(-20)
        .map((item: any) => ({ role: item.role, content: item.content.slice(0, 2000) }))
    : []

  if (!message) return NextResponse.json({ error: 'Pesan tidak boleh kosong' }, { status: 400 })

  // Tangani pesan sosial dan pesan ambigu secara lokal agar tidak dijawab dengan promosi.
  const quickReply = getSmartAssistantResponse(message, history)
  const isQuickIntent = /^(oke|ok|okay|baik|sip|yoi|ga ada|gak ada|nggak ada|tidak ada|enggak ada|ndak ada|ngga ada|udah|sudah|cukup|gapapa|gpp|nggak|enggak|gak|makasih|terima kasih|thanks|thank you|tengkyu|bye|dadah|sampai jumpa|dah dulu|sampai nanti|goodbye|svg|\?|hmm|test|tes|halo|hai|hi|p|pagi|siang|sore|malam|assalamualaikum|permisi)[!. ]*$/i.test(message)
  const isBoundaryIntent =
    /(?:ga|gak|nggak|nga|enggak|ndak|tidak)\s+(?:mau|ingin)\s+(?:edit|cerita|jelasin|menjelaskan|ditanya|pesan|order)/i.test(message) ||
    /(?:jangan|ga usah|gak usah|nggak usah|nga usah|tidak usah)\s+(?:tanya|nanya|paksa|suruh|bahas)/i.test(message)
  if (isQuickIntent || isBoundaryIntent) return NextResponse.json({ reply: quickReply })

  const geminiApiKey = process.env.GEMINI_API_KEY
  if (geminiApiKey) {
    try {
      // Gemini expects a clean conversation sequence. Ignore the UI's initial welcome
      // bubble and merge adjacent messages with the same role before sending context.
      const conversation = history.slice()
      while (conversation.length && conversation[0].role === 'assistant') conversation.shift()
      const normalized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = []
      for (const item of conversation) {
        const role = item.role === 'assistant' ? 'model' : 'user'
        const previous = normalized[normalized.length - 1]
        if (previous?.role === role) previous.parts[0].text += `\n${item.content}`
        else normalized.push({ role, parts: [{ text: item.content }] })
      }
      if (normalized[normalized.length - 1]?.role === 'user') {
        normalized[normalized.length - 1].parts[0].text += `\n${message}`
      } else {
        normalized.push({ role: 'user', parts: [{ text: message }] })
      }
      const contents = normalized

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: PAIIZENN_KNOWLEDGE }] },
            contents,
            generationConfig: {
              temperature: 0.85,
              topP: 0.95,
              maxOutputTokens: 700,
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
