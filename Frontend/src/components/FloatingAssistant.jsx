import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Loader2, MessageCircle, Send, X } from 'lucide-react';
import { HOVER, SOFT_SPRING } from '../lib/motion';
import { DEMO_BADGE } from '../services/api';

const SUGGESTED_QUESTIONS = [
  'Why is my image blurry?',
  'What does this score mean?',
];

export default function FloatingAssistant({
  analysis,
  messages,
  isReplying,
  error,
  isDemo = true,
  onSendMessage,
  open: controlledOpen,
  onOpenChange,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (next) => {
    const resolved = typeof next === 'function' ? next(open) : next;
    if (onOpenChange) onOpenChange(resolved);
    if (controlledOpen === undefined) setInternalOpen(resolved);
  };
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages, isReplying]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isReplying) return;
    setInput('');
    onSendMessage(trimmed);
  };

  return (
    <div className="fixed bottom-4 right-4 z-30 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.96 }
            }
            transition={SOFT_SPRING}
            data-lenis-prevent
            role="dialog"
            aria-label="Valtrixa AI Assistant"
            className="mb-3 flex w-[calc(100vw-2rem)] max-w-[360px] flex-col rounded-2xl border border-white/15 bg-[#111116] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <img
                  src="/logo.png"
                  alt=""
                  width={519}
                  height={344}
                  loading="lazy"
                  decoding="async"
                  className="h-5 w-auto object-contain"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-white">Valtrixa Assistant</span>
                    {isDemo && (
                      <span className="rounded-full border border-white/10 bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-zinc-300">
                        {DEMO_BADGE}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    Score {analysis?.score ?? analysis?.blurScore ?? 84}% · {analysis?.angle ?? analysis?.motionAngle ?? 32}° ·{' '}
                    {analysis?.lengthPx ?? analysis?.motionLengthPx ?? 28}px
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Assistant"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              data-lenis-prevent
              className="h-[230px] space-y-2.5 overflow-y-auto px-4 py-3"
            >
              {messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-xs text-zinc-500">
                  Ask a question about the current blur analysis.
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white'
                          : 'border border-white/10 bg-white/[0.05] text-zinc-200'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))
              )}

              {isReplying && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-zinc-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
                    Analyzing...
                  </div>
                </div>
              )}
            </div>

            {/* Error banner */}
            {error && (
              <p
                role="alert"
                className="mx-4 mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-200"
              >
                {error}
              </p>
            )}

            {/* Suggested prompts */}
            <div className="flex flex-wrap gap-1.5 border-t border-white/10 px-4 pt-2.5 pb-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isReplying}
                  onClick={() => onSendMessage(q)}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-300 transition-colors hover:border-violet-400/50 hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="px-4 pb-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0A0A0E] px-3 py-2 focus-within:border-violet-500/60">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about this photo..."
                  className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isReplying}
                  aria-label="Send message"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white disabled:opacity-40 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating trigger button */}
      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        whileHover={prefersReducedMotion ? undefined : { scale: 1.04, transition: HOVER }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
        transition={SOFT_SPRING}
        aria-label={open ? 'Close AI Assistant chat' : 'Open AI Assistant chat'}
        className="ml-auto flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-4 py-3 text-xs font-semibold text-white shadow-[0_8px_30px_rgba(124,58,237,0.45)] cursor-pointer"
      >
        {open ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
        <span className="hidden sm:inline">AI Assistant</span>
      </motion.button>
    </div>
  );
}
