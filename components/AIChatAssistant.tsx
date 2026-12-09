'use client'

import { useEffect, useRef, useState } from 'react'
import ZenAvatar from '@/components/ZenAvatar'

interface Message {
  id: string
  role: 'user' | 'assistant'
  text: string
  time: string
}

function cleanForSpeech(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/https?:\/\/\S+/g, 'tautan')
    .replace(/[📹🎨✨🚀🛡️✓•]/g, '')
    .replace(/\n+/g, '. ')
    .trim()
}

export default function AIChatAssistant() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [notice, setNotice] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Wihh, halo! Aku ZEN 😎 Mau ngobrol atau ada yang pengin kamu tanyain? Gas aja.',
      time: 'Baru saja',
    },
  ])

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const quickPrompts = [
    'Berapa harga edit video?',
    'Ada layanan edit foto HD?',
    'Bagaimana cara memesan?',
    'Berapa lama pengerjaannya?',
  ]

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isOpen, loading])

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function speak(text: string) {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(cleanForSpeech(text))
    utterance.lang = 'id-ID'
    utterance.rate = 1
    utterance.pitch = 0.92
    utterance.volume = 1
    const voices = window.speechSynthesis.getVoices()
    const indonesianVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith('id'))
    if (indonesianVoice) utterance.voice = indonesianVoice
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  function toggleVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setNotice('Browser ini belum mendukung fitur suara. Coba gunakan Chrome atau Edge terbaru.')
      return
    }
    if (voiceEnabled) {
      window.speechSynthesis.cancel()
      setVoiceEnabled(false)
      setSpeaking(false)
      setNotice('Suara ZEN dimatikan.')
    } else {
      setVoiceEnabled(true)
      setNotice('Suara ZEN aktif. Jawaban berikutnya akan dibacakan.')
      window.speechSynthesis.getVoices()
      inputRef.current?.focus()
    }
  }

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
    setNotice('')

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.map((message) => ({ role: message.role, content: message.text })),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Permintaan belum berhasil')
      const botReply = data.reply || 'Maaf, aku belum bisa menjawab. Coba tanyakan lagi atau hubungi admin PAIIZENN.'
      setMessages((prev) => [...prev, {
        id: 'bot-' + Date.now(),
        role: 'assistant',
        text: botReply,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      }])
      speak(botReply)
    } catch {
      const errorReply = 'Koneksi sedang bermasalah. Silakan coba lagi atau hubungi admin PAIIZENN melalui WhatsApp.'
      setMessages((prev) => [...prev, {
        id: 'bot-err-' + Date.now(),
        role: 'assistant',
        text: errorReply,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      }])
      speak(errorReply)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed left-3 sm:left-6 bottom-[calc(env(safe-area-inset-bottom)+12px)] sm:bottom-6 z-[60] flex flex-col items-start">
      {isOpen && (
        <section className="mb-3 w-[min(92vw,25rem)] max-w-[calc(100vw-24px)] h-[min(590px,calc(100dvh-env(safe-area-inset-bottom)-104px))] rounded-[1.7rem] glass-panel border border-cyan-400/30 shadow-[0_25px_80px_rgba(2,132,199,.22)] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200" aria-label="Chat asisten virtual ZEN">
          <header className="px-4 py-3 bg-gradient-to-r from-slate-950 via-blue-950 to-cyan-950 border-b border-cyan-300/15 flex items-center gap-3">
            <ZenAvatar compact speaking={speaking} />
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold text-sm text-white">ZEN <span className="text-cyan-300">/ PAIIZENN AI</span></h3>
              <p className="text-[11px] text-cyan-200/80 flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${speaking ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'}`} />
                {speaking ? 'Sedang berbicara…' : loading ? 'Sedang berpikir…' : 'Online · siap ngobrol'}
              </p>
            </div>
            <button type="button" onClick={toggleVoice} className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${voiceEnabled ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'}`} aria-pressed={voiceEnabled}>
              {voiceEnabled ? '🔊 Suara ON' : '🔈 Aktifkan suara'}
            </button>
            <button type="button" onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors" aria-label="Tutup ZEN">✕</button>
          </header>

          <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3.5 text-xs">
            <div className="flex items-center gap-3 rounded-2xl border border-cyan-400/15 bg-cyan-950/20 p-3">
              <ZenAvatar speaking={speaking} />
              <div>
                <p className="font-bold text-cyan-100">Halo, aku ZEN!</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">Ngobrol santai aja. Mau bahas apa nih?</p>
                <p className="mt-2 text-[9px] uppercase tracking-[.18em] text-cyan-400">PAIIZENN AI · GEN Z MODE</p>
              </div>
            </div>

            {messages.map((message) => (
              <div key={message.id} className={`flex gap-2.5 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {message.role === 'assistant' && <div className="mt-0.5"><ZenAvatar compact speaking={speaking} /></div>}
                <div className={`max-w-[82%] rounded-2xl px-3.5 py-3 leading-relaxed whitespace-pre-wrap ${message.role === 'user' ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-cyan-950/30' : 'bg-white/[0.05] border border-white/10 text-slate-200'}`}>
                  <div>{message.text}</div>
                  <div className={`text-[9px] mt-1.5 text-right ${message.role === 'user' ? 'text-white/65' : 'text-slate-500'}`}>{message.time}</div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-cyan-200 text-xs">
                <ZenAvatar compact />
                <div className="rounded-2xl border border-cyan-400/15 bg-cyan-950/30 px-3 py-2.5">ZEN sedang menyusun jawaban…</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {messages.length <= 2 && (
            <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar">
              {quickPrompts.map((prompt) => (
                <button key={prompt} type="button" onClick={() => handleSend(prompt)} disabled={loading} className="whitespace-nowrap rounded-full border border-cyan-400/20 bg-cyan-950/50 px-2.5 py-1.5 text-[10px] text-cyan-100 hover:bg-cyan-500/20 disabled:opacity-50">{prompt}</button>
              ))}
            </div>
          )}

          {notice && <p role="status" className="px-4 pb-2 text-[10px] text-cyan-200/80">{notice}</p>}

          <form onSubmit={(event) => { event.preventDefault(); handleSend() }} className="p-3 bg-slate-950/80 border-t border-white/10 flex items-center gap-2">
            <input ref={inputRef} type="text" placeholder="Tanya sesuatu ke ZEN…" className="inp text-xs py-2.5 px-3 min-h-[40px] flex-1 rounded-xl" value={input} onChange={(event) => setInput(event.target.value)} aria-label="Pesan untuk ZEN" />
            <button type="submit" disabled={loading || !input.trim()} className="btn text-xs px-3.5 py-2.5 min-h-[40px] rounded-xl font-bold disabled:opacity-50" aria-label="Kirim pesan">➤</button>
          </form>
        </section>
      )}

      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={isOpen ? 'Tutup asisten ZEN' : 'Buka asisten ZEN'}
          aria-expanded={isOpen}
          className="group relative flex min-h-12 items-center gap-2 rounded-2xl border border-cyan-300/30 bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-950 px-2.5 py-2 shadow-[0_12px_40px_rgba(8,145,178,.25)] transition duration-300 hover:-translate-y-1 hover:border-cyan-200/60"
        >
          <ZenAvatar compact speaking={speaking} />
          <span className="pr-2 text-left">
            <span className="block text-xs font-black tracking-wide text-white">ZEN</span>
            <span className="block text-[9px] text-cyan-200/80">{isOpen ? 'Tutup asisten' : 'Temui asisten AI'}</span>
          </span>
          <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-slate-950 bg-emerald-400" />
        </button>
      </div>
    </div>
  )
}
