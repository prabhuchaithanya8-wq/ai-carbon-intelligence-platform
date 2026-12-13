import { useEffect, useRef, useState } from 'react'
import { MessageCircle, X, Send, Bot, Sparkles, Trash2 } from 'lucide-react'
import api from '../services/api.js'

const QUICK = [
  'How do I log electricity usage?',
  'How is my CO2e calculated?',
  'How do I set a reduction target?',
  'Where are my emission hotspots?',
]

export default function Chatbot() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cip-chat') || 'null') || [
        { role: 'assistant', content: "Hi! I'm CarbonMate 🌿 — ask me about activities, footprints, targets, analytics, forecasts, or reports… or anything general like learning Python." },
      ]
    } catch {
      return [{ role: 'assistant', content: "Hi! I'm CarbonMate 🌿 — ask me about this Carbon Intelligence Platform." }]
    }
  })
  const bottomRef = useRef(null)

  useEffect(() => {
    localStorage.setItem('cip-chat', JSON.stringify(messages.slice(-30)))
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  async function send(text) {
    const msg = (text ?? input).trim()
    if (!msg || loading) return
    setInput('')
    const next = [...messages, { role: 'user', content: msg }]
    setMessages(next)
    setLoading(true)
    try {
      const { data } = await api.post('/api/chatbot/chat', {
        message: msg,
        history: next.slice(-10),
      })
      setMessages([...next, { role: 'assistant', content: data.reply }])
    } catch (err) {
      const detail = err.response?.data?.detail
      const friendly = typeof detail === 'string' ? detail : 'Backend unreachable. Make sure FastAPI runs on :8000 and try again.'
      setMessages([...next, { role: 'assistant', content: friendly }])
    } finally {
      setLoading(false)
    }
  }

  function clear() {
    const hello = { role: 'assistant', content: "Chat cleared. Ask me anything about the Carbon Intelligence Platform! 🌿" }
    setMessages([hello])
    localStorage.removeItem('cip-chat')
  }

  return (
    <>
      {/* Floating button — bottom right */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open CarbonMate chatbot"
          className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-glow transition-transform hover:scale-105 hover:bg-brand-500 dark:bg-brand-500 dark:hover:bg-brand-400"
        >
          <MessageCircle size={24} />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-60" />
            <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[9px] font-bold dark:bg-brand-400 dark:text-pine-900">
              <Sparkles size={10} />
            </span>
          </span>
        </button>
      )}

      {/* Chat window — bottom right, light + dark mode */}
      {open && (
        <div className="fixed bottom-5 right-5 z-50 flex h-[480px] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-pine-200 bg-white shadow-glow dark:border-white/10 dark:bg-[#101715]">
          {/* Header */}
          <div className="flex items-center gap-2.5 bg-brand-600 px-4 py-3 text-white dark:bg-brand-700">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
              <Bot size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold leading-tight">CarbonMate</p>
              <p className="truncate text-[11px] opacity-80">Carbon Platform assistant • ask anything</p>
            </div>
            <button onClick={clear} aria-label="Clear chat" className="rounded-lg p-1.5 hover:bg-white/20">
              <Trash2 size={16} />
            </button>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-lg p-1.5 hover:bg-white/20">
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#f3f8f4] p-3 dark:bg-[#0b0f0e]">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[13px] leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-br-md bg-brand-600 text-white dark:bg-brand-500'
                      : 'rounded-bl-md border border-pine-200 bg-white text-pine-800 dark:border-white/10 dark:bg-white/5 dark:text-pine-100'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-pine-200 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-white/5">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${d * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick suggestions */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-pine-200 bg-white px-2.5 py-2 dark:border-white/10 dark:bg-[#101715]">
            {QUICK.map((q) => (
              <button
                key={q}
                onClick={() => send(q)}
                disabled={loading}
                className="whitespace-nowrap rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-brand-300 dark:hover:bg-white/10"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => { e.preventDefault(); send() }}
            className="flex items-center gap-2 border-t border-pine-200 bg-white p-2.5 dark:border-white/10 dark:bg-[#101715]"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about the carbon platform…"
              className="min-w-0 flex-1 rounded-xl border border-pine-200 bg-[#f3f8f4] px-3 py-2 text-[13px] text-pine-800 outline-none placeholder:text-pine-400 focus:border-brand-400 dark:border-white/10 dark:bg-white/5 dark:text-pine-100 dark:placeholder:text-pine-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white hover:bg-brand-500 disabled:opacity-40 dark:bg-brand-500 dark:hover:bg-brand-400"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
