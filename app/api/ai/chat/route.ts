import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const PAIIZENN_KNOWLEDGE = `
Anda adalah AI Konsultan Jasdit (Jasa Edit) resmi dari PAIIZENN.
Kepribadian Anda: Ramah, gaul santun, kreatif, antusias, solutif, dan profesional.
Gunakan sapaan akrab seperti "Kak" atau "Sob".

Informasi Layanan & Harga PAIIZENN:
- 1 Video Reels / TikTok / Shorts (durasi hingga 60 detik): Rp5.000 (beat-sync, subtitle animasi kekinian, sound effect, color grading sinematik).
- Kolaborasi 2 Orang: Rp8.000 (multi-cam 2 sudut pandang, ritme seru, transisi mulus).
- Kolaborasi 3 Orang: Rp11.000 (multi-cam 3 creator, highlight momen lucu/intens).
- Kolaborasi 4 Orang: Rp13.000 (squad gaming/vlog 4 sudut pandang lengkap).
- Kolaborasi 5 Orang: Rp15.000 (kompilasi squad 5 orang dengan efek lengkap).
- HD Foto Retouching: Harga dikonfirmasi oleh admin (peningkatan ketajaman AI, lighting correction, retouch kulit natural).
- Desain Logo / Thumbnail: Harga dikonfirmasi oleh admin (vektor logo orisinal, thumbnail YouTube CTR tinggi).

Ketentuan & Alur Layanan:
- Estimasi waktu pengerjaan: 1–2 hari kerja (tergantung antrean).
- Garansi Revisi: Gratis revisi minor hingga 2x (penggantian teks/subtitle, timing musik, penyesuaian warna, potongan klip).
- Cara kirim bahan: Unggah file mentahan ke Google Drive / Dropbox / OneDrive, lalu bagikan tautannya dengan akses "Siapa saja yang memiliki link" pada form pemesanan.
- Format hasil: File MP4 Full HD 1080p atau 4K 60fps siap unggah langsung ke TikTok/Instagram/YouTube.
- Pembayaran: Transfer Bank (BCA/Mandiri/BRI) dan E-Wallet (QRIS, DANA, GoPay, OVO).
- WhatsApp Admin Resmi: 6288242311963.
`

// Engine Cerdas Penjawab Tanya Jawab Jasdit (Built-in Knowledge Engine)
function getSmartAssistantResponse(message: string, history: ChatMessage[]): string {
  const m = message.toLowerCase().trim()

  // 1. Sapaan / Salam
  if (/^(halo|hai|hi|p|pagi|siang|sore|malam|assalamualaikum|permisi)/i.test(m)) {
    return 'Halo Kak! 👋 Selamat datang di PAIIZENN. Saya AI Asisten Jasdit yang siap bantu Kakak seputar rekomendasi gaya edit, cek harga paket, alur pengiriman bahan mentah, hingga garansi revisi. Ada yang ingin Kakak tanyakan?'
  }

  // 2. Tanya Harga / Paket Kolaborasi
  if (m.includes('kolaborasi') || m.includes('mabar') || m.includes('orang')) {
    if (m.includes('2') || m.includes('dua')) {
      return 'Untuk paket **Kolaborasi 2 Orang**, biayanya cuma **Rp8.000** aja per video kak! Sudah mencakup multi-cam 2 sudut pandang, beat-sync transisi dinamis, subtitle animasi, dan sound effect seru. Mau langsung dipesan?'
    }
    if (m.includes('3') || m.includes('tiga')) {
      return 'Untuk paket **Kolaborasi 3 Orang**, biayanya **Rp11.000** kak! Cocok banget buat gameplay mabar squad bertiga atau obrolan podcast/vlog 3 kreator.'
    }
    if (m.includes('4') || m.includes('empat')) {
      return 'Untuk paket **Kolaborasi 4 Orang**, harganya **Rp13.000** kak! Editing squad 4 sudut pandang dengan transisi sinematik dan highlight momen paling seru.'
    }
    if (m.includes('5') || m.includes('lima')) {
      return 'Untuk paket **Kolaborasi 5 Orang**, biayanya cuma **Rp15.000** kak! Paket paling komplit untuk full squad dengan color grading dan subtitle pop-up.'
    }
    return 'Untuk paket kolaborasi video, PAIIZENN punya pilihan hemat:\n\n• **Kolaborasi 2 Orang**: Rp8.000\n• **Kolaborasi 3 Orang**: Rp11.000\n• **Kolaborasi 4 Orang**: Rp13.000\n• **Kolaborasi 5 Orang**: Rp15.000\n\nSemua paket kolaborasi sudah termasuk pemotongan dead-air, subtitle animasi, dan garansi revisi 2x lho kak!'
  }

  // 3. Tanya Harga 1 Video / TikTok / Reels / Shorts
  if (m.includes('1 video') || m.includes('satu video') || m.includes('tiktok') || m.includes('reels') || m.includes('shorts') || m.includes('jedag')) {
    return 'Untuk **1 Video Reels / TikTok / Shorts** (durasi hingga 60 detik), biayanya sangat ramah kantong: cuma **Rp5.000** aja kak! ✨\n\nSudah dapat:\n✓ Ritme beat sync dinamis\n✓ Subtitle pop-up animasi modern\n✓ Color grading sinematik\n✓ Sound FX dramatis\n✓ Garansi revisi 2x\n\nKakak bisa langsung klik tombol "Pilih Paket" di bagian Layanan untuk mulai pesan ya!'
  }

  // 4. Tanya Desain Logo / Thumbnail
  if (m.includes('logo') || m.includes('thumbnail') || m.includes('desain')) {
    return 'Untuk layanan **Desain Logo & Thumbnail YouTube**, biayanya akan dikonfirmasi langsung oleh admin sesuai tingkat kerumitan konsep kak. Kami menyediakan file vektor master resolusi tinggi, versi transparan, dan desain thumbnail CTR tinggi yang memikat klik! Kakak bisa konsultasi langsung via form pemesanan atau chat WhatsApp admin.'
  }

  // 5. Tanya Edit Foto / HD Foto
  if (m.includes('foto') || m.includes('retouch') || m.includes('hd')) {
    return 'Untuk layanan **HD Foto Retouching**, kami menggunakan kombinasi teknik profesional dan AI Enhancement untuk meningkatkan ketajaman gambar, memperbaiki lighting/pencahayaan, dan memperhalus tekstur kulit secara natural tanpa terlihat palsu. Harganya fleksibel dikonfirmasi via admin kak.'
  }

  // 6. Tanya Daftar Semua Harga / Pricelist
  if (m.includes('harga') || m.includes('biaya') || m.includes('tarif') || m.includes('pricelist') || m.includes('daftar harga') || m.includes('paket')) {
    return 'Berikut daftar harga paket jasdit di PAIIZENN kak:\n\n📹 **Kategori Video:**\n1. 1 Video Reels/TikTok (durasi max 60s): **Rp5.000**\n2. Kolaborasi 2 Orang: **Rp8.000**\n3. Kolaborasi 3 Orang: **Rp11.000**\n4. Kolaborasi 4 Orang: **Rp13.000**\n5. Kolaborasi 5 Orang: **Rp15.000**\n\n🎨 **Kategori Foto & Desain:**\n6. HD Foto Retouching: *Konfirmasi Admin*\n7. Desain Logo & Thumbnail: *Konfirmasi Admin*\n\nSemua paket dijamin beres 1–2 hari kerja dan ada garansi revisi 2x!'
  }

  // 7. Tanya Waktu / Berapa Lama Pengerjaan
  if (m.includes('lama') || m.includes('waktu') || m.includes('berapa hari') || m.includes('jam') || m.includes('durasi pengerjaan') || m.includes('deadline')) {
    return 'Estimasi waktu pengerjaan standar di PAIIZENN adalah **1–2 hari kerja** tergantung durasi bahan dan antrean kak. Kami selalu mengutamakan ketepatan waktu tanpa mengorbankan kualitas visual!'
  }

  // 8. Tanya Cara Kirim Bahan Mentah / Google Drive
  if (m.includes('kirim') || m.includes('bahan') || m.includes('mentah') || m.includes('drive') || m.includes('file') || m.includes('unggah') || m.includes('upload')) {
    return 'Cara kirim bahan mentahan gampang banget kak:\n\n1. Unggah video mentah Kakak ke **Google Drive**, **Dropbox**, atau **OneDrive**.\n2. Pastikan akses tautan disetel ke *"Siapa saja yang memiliki link (Anyone with the link can view/download)"*.\n3. Cantumkan link tersebut di kolom formulir pemesanan PAIIZENN.\n4. Tim editor kami akan langsung mengunduh dan mulai mengerjakan!'
  }

  // 9. Tanya Garansi Revisi
  if (m.includes('revisi') || m.includes('garansi') || m.includes('kurang cocok') || m.includes('ubah') || m.includes('salah')) {
    return 'Tenang kak, setiap pesanan di PAIIZENN sudah termasuk **Garansi Revisi Gratis hingga 2x**! 🛡️\n\nRevisi mencakup penyesuaian potongan klip, timing musik, penggantian teks subtitle, atau tone warna sampai Kakak benar-benar puas.'
  }

  // 10. Tanya Pembayaran / Metode Bayar
  if (m.includes('bayar') || m.includes('transfer') || m.includes('qris') || m.includes('rekening') || m.includes('metode') || m.includes('dana') || m.includes('gopay')) {
    return 'Metode pembayaran di PAIIZENN sangat praktis kak:\n\n✓ **Transfer Bank**: BCA, Mandiri, BRI\n✓ **E-Wallet & QRIS**: QRIS semua bank/e-wallet, DANA, GoPay, OVO, ShopeePay.\n\nSetelah pesanan diverifikasi via WhatsApp, admin kami akan mengirimkan rincian invoice dan kode QRIS/rekening.'
  }

  // 11. Tanya Rekomendasi Edit Produk / Bisnis / Jualan
  if (m.includes('jual') || m.includes('produk') || m.includes('iklan') || m.includes('bisnis') || m.includes('olshop')) {
    return 'Untuk kebutuhan iklan jualan atau produk olshop, kami sangat menyarankan paket **1 Video Reels/TikTok** (Rp5.000) dengan gaya hook 3 detik pertama memikat, teks promo jelas, transisi eye-catching, dan audio trending yang terbukti meningkatkan konversi penjualan kak!'
  }

  // 12. Tanya Kontak / WhatsApp Admin
  if (m.includes('wa') || m.includes('whatsapp') || m.includes('kontak') || m.includes('nomor') || m.includes('hubungi')) {
    return 'Kakak bisa langsung chat admin kami via WhatsApp resmi di **+62 882-4231-1963**, atau langsung klik tombol WhatsApp melayang di pojok kanan bawah layar untuk konsultasi instan!'
  }

  // 13. Ucapan Terima Kasih
  if (m.includes('makasih') || m.includes('terima kasih') || m.includes('thanks') || m.includes('ok') || m.includes('oke') || m.includes('siap')) {
    return 'Sama-sama Kak! Senang bisa membantu. Kalau mau pesan, langsung pilih paket di bagian Layanan atau klik formulir pemesanan ya. Tim PAIIZENN siap menyulap video Kakak jadi luar biasa! 🚀'
  }

  // Jawaban Default yang Solutif
  return 'Terima kasih atas pertanyaannya kak! Di PAIIZENN, kami menyediakan jasa edit video (Reels/TikTok mulai Rp5.000, Kolaborasi squad 2–5 orang mulai Rp8.000), HD Foto Retouching, dan Desain Logo. Pengerjaan cepat 1–2 hari kerja dengan garansi 2x revisi gratis. Ada yang ingin Kakak ketahui lebih detail mengenai paket tertentu?'
}

export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Data tidak valid' }, { status: 400 })
  }

  const message = String(body.message || '').trim()
  const history: ChatMessage[] = Array.isArray(body.history) ? body.history : []

  if (!message) {
    return NextResponse.json({ error: 'Pesan tidak boleh kosong' }, { status: 400 })
  }

  // Jika ada GEMINI_API_KEY disetel di env, gunakan Gemini AI model resmi
  const geminiApiKey = process.env.GEMINI_API_KEY
  if (geminiApiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${PAIIZENN_KNOWLEDGE}\n\nPertanyaan Klien: ${message}` }],
              },
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 500,
            },
          }),
        }
      )

      const geminiData = await response.json()
      const aiReply =
        geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || null

      if (aiReply) {
        return NextResponse.json({ reply: aiReply })
      }
    } catch (err) {
      console.warn('Gemini API call failed, using built-in NLP engine:', err)
    }
  }

  // Gunakan engine cerdas built-in yang responsif dan akurat
  const reply = getSmartAssistantResponse(message, history)
  return NextResponse.json({ reply })
}

