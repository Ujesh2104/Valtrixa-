import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Send, X } from 'lucide-react';
import { SOFT_SPRING } from '../lib/motion';
import { DEMO_BADGE } from '../services/api';

const SUGGESTED_QUESTIONS = [
  'Why is my image blurry?',
  'What does this score mean?',
  'Back to panning blur',
];

export default function DarkroomAssistant({
  activePhoto,
  analysis,
  messages,
  isReplying,
  error = '',
  isDemo = true,
  onSendMessage,
  onClose,
}) {
  const reduce = useReducedMotion();
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isReplying, activePhoto?.id]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isReplying) return;
    setInput('');
    onSendMessage(trimmed);
  };

  return (
    <motion.aside
      initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, x: 20 }}
      transition={{ ...SOFT_SPRING, delay: reduce ? 0 : 0.2 }}
      aria-label="Darkroom Assistant panel"
      className="flex w-full shrink-0 flex-col rounded-2xl border border-white/10 bg-[#111114] lg:h-full lg:w-[350px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-xl text-white leading-none">
              Assistant
            </h2>
            {isDemo && (
              <span className="rounded-full border border-white/10 bg-[#0A0A0A] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                Demo result
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-[11px] text-zinc-400">
            {activePhoto && analysis
              ? `${activePhoto.name} · ${analysis.score}/100 · ${analysis.angle}°`
              : `No photo selected · ${DEMO_BADGE}`}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Assistant panel"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0A0A0A] text-zinc-400 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="dark-scrollbar flex-1 space-y-2.5 overflow-y-auto px-4 py-3 min-h-[200px]"
      >
        {messages.length === 0 ? (
          <p className="text-xs leading-relaxed text-zinc-400">
            Select or upload a photo on the left, or pick a suggested question
            below to ask about blur metrics and shutter technique.
          </p>
        ) : (
          messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={SOFT_SPRING}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white'
                    : 'border border-white/10 bg-[#0A0A0A] text-zinc-200'
                }`}
              >
                {msg.text}
              </div>
            </motion.div>
          ))
        )}

        {isReplying && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="flex justify-start"
          >
            <div
              aria-label="Assistant is typing"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0A0A0A] px-3.5 py-2.5"
            >
              {[0, 1, 2].map((dotIdx) => (
                <motion.span
                  key={dotIdx}
                  className="h-1.5 w-1.5 rounded-full bg-zinc-400"
                  animate={
                    reduce
                      ? { opacity: [0.35, 1, 0.35] }
                      : { y: [0, -4, 0] }
                  }
                  transition={{
                    duration: 0.55,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: dotIdx * 0.12,
                  }}
                />
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Suggested Questions + Input */}
      <div className="border-t border-white/10 p-3">
        {error && (
          <p
            role="alert"
            className="mb-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-200"
          >
            {error}
          </p>
        )}
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              disabled={isReplying}
              onClick={() => onSendMessage(question)}
              className="rounded-full border border-white/10 bg-[#0A0A0A] px-2.5 py-1 text-[11px] text-zinc-300 transition-colors hover:border-[#EC4899]/50 hover:text-white disabled:opacity-50 cursor-pointer"
            >
              {question}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about blur, shutter speed..."
            aria-label="Ask Assistant about this photo"
            className="flex-1 rounded-xl border border-white/10 bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#7C3AED] focus:outline-none"
          />
          <motion.button
            type="submit"
            whileTap={!isReplying && input.trim() && !reduce ? { scale: 0.97 } : undefined}
            transition={SOFT_SPRING}
            disabled={!input.trim() || isReplying}
            aria-label="Send question"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </motion.button>
        </form>
      </div>
    </motion.aside>
  );
}
