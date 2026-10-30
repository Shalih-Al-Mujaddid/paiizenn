'use client'

import { useState } from 'react'

export default function FAQSection({ whatsapp }: { whatsapp: string }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  const faqs = [
    {
      q: 'Berapa lama estimasi waktu pengerjaan?',
      a: 'Waktu pengerjaan standar adalah 1–2 hari kerja tergantung durasi bahan dan kompleksitas efek. Untuk paket kolaborasi atau editing skala besar, timeline akan disepakati bersama sebelum pengerjaan dimulai.',
    },
    {
      q: 'Bagaimana cara mengirimkan bahan video/mentahan?',
      a: 'Anda cukup mengunggah file ke Google Drive, Dropbox, atau OneDrive, lalu cantumkan link-nya pada formulir pemesanan. Pastikan pengaturan privasi link disetel ke "Siapa saja yang memiliki link (Anyone with the link can view/download)".',
    },
    {
      q: 'Apakah ada garansi revisi jika hasil belum sesuai?',
      a: 'Ya, setiap paket sudah mencakup garansi revisi hingga 2x (minor revisi seperti penggantian teks, timing musik, potongan klip, atau penyesuaian warna) untuk memastikan hasil akhir memuaskan.',
    },
    {
      q: 'Bagaimana metode pembayarannya?',
      a: 'Pembayaran dapat dilakukan melalui Transfer Bank (BCA/Mandiri/BRI) maupun E-Wallet (QRIS, GoPay, OVO, DANA). Untuk pesanan dengan konfirmasi harga, invoice akan dikirim via WhatsApp sebelum pengerjaan dimulai.',
    },
    {
      q: 'Format apa yang akan saya terima saat video selesai?',
      a: 'File final akan dikirim dalam format MP4 (H.264/H.265) Full HD 1080p atau 4K 60fps dengan bitrate optimal yang langsung siap diunggah ke YouTube, Instagram Reels, TikTok, atau platform lainnya.',
    },
  ]

  const waNum = whatsapp.replace(/\D/g, '') || '6288242311963'

  return (
    <section id="faq" className="py-20 scroll-mt-16">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30">
            Pusat Bantuan
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h2>
          <p className="text-slate-300 text-sm mt-2">
            Informasi lengkap seputar alur kerja, revisi, dan pengiriman file.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx
            return (
              <div
                key={idx}
                className="rounded-2xl border border-white/10 bg-panel/70 overflow-hidden transition-all duration-200"
              >
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full p-5 text-left font-bold text-base sm:text-lg text-white flex items-center justify-between gap-4 hover:text-cyan-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  <span
                    className={`w-7 h-7 rounded-full bg-white/5 flex items-center justify-center shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 bg-cyan-500/20 text-cyan-400' : 'text-slate-400'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-slate-300 text-sm leading-relaxed border-t border-white/5">
                    {faq.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="text-center mt-10 p-6 rounded-2xl glass-panel border border-white/10">
          <p className="text-sm text-slate-300">
            Punya pertanyaan lain atau butuh penawaran kustom untuk proyek Anda?
          </p>
          <a
            href={`https://wa.me/${waNum}?text=${encodeURIComponent(
              'Halo admin PAIIZENN, saya ingin konsultasi proyek edit video/desain.'
            )}`}
            target="_blank"
            rel="noreferrer"
            className="ghost inline-flex items-center gap-2 mt-3 text-cyan-400 border-cyan-500/30 hover:border-cyan-400 text-xs sm:text-sm font-semibold"
          >
            <span>💬 Konsultasi Langsung via WhatsApp Admin</span>
          </a>
        </div>
      </div>
    </section>
  )
}

