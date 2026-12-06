'use client'

import { useState, useRef, useEffect } from 'react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  text: string
  time: string
}

export default function AIChatAssistant() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Halo Kak! 👋 Saya **PAIIZENN AI**, konsultan jasdit virtual. Butuh rekomendasi paket video, cek pricelist, atau mau tanya alur pengiriman bahan mentah? Silakan tanyakan di sini ya!',
      time: 'Baru saja',
    },
  ])

  const messagesEndRef = useRef<HTMLDivElement>(null)

  const quickPrompts = [
    '💰 Berapa harga edit video TikTok/Reels?',
    '👥 Harga kolaborasi 2 atau 3 orang?',
    '⏱️ Berapa lama pengerjaan videonya?',
    '📁 Bagaimana cara kirim video mentahan?',
    '🛡️ Apakah ada garansi revisi gratis?',
  ]

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    if (isOpen) {
      scrollToBottom()
    }
  }, [messages, isOpen])

  async function handleSend(textToSend?: string) {
    const text = (textToSend || input).trim()
    if (!text || loading) return

    const userMsg: Message = {
      id: 'user-' + Date.now(),
      role: 'user',
      text,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages((prev) => [...prev, userMsg])
    if (!textToSend) setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.map((m) => ({ role: m.role, content: m.text })),
        }),
      })

      const data = await res.json()
      const botReply = data.reply || 'Maaf, terjadi kendala teknis. Silakan tanyakan kembali atau hubungi admin via WhatsApp.'

      const botMsg: Message = {
        id: 'bot-' + Date.now(),
        role: 'assistant',
        text: botReply,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      }

      setMessages((prev) => [...prev, botMsg])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: 'bot-err-' + Date.now(),
          role: 'assistant',
          text: 'Maaf kak, koneksi sedang tidak stabil. Silakan klik WhatsApp untuk tanya langsung ke tim admin kami ya!',
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed bottom-4 left-3 sm:bottom-6 sm:left-6 z-50">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-3 w-[min(92vw,24rem)] max-w-[calc(100vw-24px)] max-h-[min(560px,calc(100dvh-112px))] h-[min(520px,calc(100dvh-112px))] rounded-3xl glass-panel border border-cyan-500/40 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-cyan-950/90 via-panel to-indigo-950/90 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-400 to-indigo-600 flex items-center justify-center text-lg shadow-md shadow-cyan-500/30">
                ✨
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white flex items-center gap-1.5">
                  <span>PAIIZENN AI Assistant</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40">
                    Jasdit AI
                  </span>
                </h3>
                <p className="text-[11px] text-cyan-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Siap Menjawab 24/7
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-cyan-950 border border-cyan-500/30 flex items-center justify-center text-xs shrink-0 mt-0.5">
                    🤖
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl p-3.5 leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-medium shadow-md shadow-cyan-500/20'
                      : 'bg-white/[0.05] border border-white/10 text-slate-200'
                  }`}
                >
                  <div>{m.text}</div>
                  <div
                    className={`text-[9px] mt-1.5 text-right ${
                      m.role === 'user' ? 'text-white/70' : 'text-slate-400'
                    }`}
                  >
                    {m.time}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-2.5 items-center text-slate-400 text-xs">
                <div className="w-7 h-7 rounded-lg bg-cyan-950 border border-cyan-500/30 flex items-center justify-center text-xs">
                  🤖
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.4s]" />
                  <span className="text-[11px] text-cyan-300 ml-1">AI sedang menganalisis…</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Suggestions */}
          {messages.length <= 2 && (
            <div className="px-3 pb-2 flex flex-nowrap gap-1.5 overflow-x-auto no-scrollbar">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(p)}
                  className="whitespace-nowrap px-2.5 py-1 rounded-full text-[10px] bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 hover:text-white transition-all shrink-0"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          {/* Footer Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSend()
            }}
            className="p-3 bg-panel/90 border-t border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Tanya harga, gaya edit, revisi..."
              className="inp text-xs py-2 px-3 min-h-[38px] flex-1 rounded-xl"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn text-xs px-3.5 py-2 min-h-[38px] rounded-xl font-bold flex items-center justify-center"
              title="Kirim pesan"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-3 rounded-full bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 text-slate-950 font-extrabold text-xs shadow-xl shadow-cyan-500/30 flex items-center gap-2 hover:scale-105 transition-all duration-300 group border border-cyan-300/40"
      >
        <span className="w-6 h-6 rounded-full bg-slate-950 text-cyan-300 flex items-center justify-center text-xs group-hover:rotate-12 transition-transform">
          ✨
        </span>
        <span className="text-white drop-shadow font-black tracking-wide">
          {isOpen ? 'Tutup AI' : 'Tanya AI Jasdit'}
        </span>
        <span className="w-2 h-2 rounded-full bg-cyan-300 animate-ping" />
      </button>
    </div>
  )
}

