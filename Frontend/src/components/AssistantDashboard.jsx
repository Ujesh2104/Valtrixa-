import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  MessageSquarePlus,
  Paperclip,
  ScanSearch,
  Send,
  Wand2,
  X,
} from 'lucide-react';
import { analyzeImage } from '../services/analyzeApi';
import { restoreImage } from '../services/api';
import { DEMO_REPLY_LABEL, sendMessage } from '../services/chatApi';
import { renderRestoredDataUrl } from '../utils/imageBlur';
import DashboardSidebar from './DashboardSidebar';

const GRADIENT_BG = 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)';
const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

const STARTER_CARDS = [
  'How do I prevent motion blur?',
  'What shutter speed should I use?',
  'How can I fix a blurred photo?',
  'Analyse my photo',
];

export default function AssistantDashboard({
  onGoRestore,
  onGoAnalyzer,
  onBackHome,
}) {
  const reduce = useReducedMotion();
  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);
  const activeSessionRef = useRef(0);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [draftPhoto, setDraftPhoto] = useState(null); // { file, url, name, size }
  const [attachError, setAttachError] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isTyping]);

  const handleAttachFile = (file) => {
    setAttachError('');
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setAttachError('Unsupported format. Please attach a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setAttachError('Photo exceeds 10MB limit. Please choose a smaller image.');
      return;
    }
    const url = URL.createObjectURL(file);
    setDraftPhoto({ file, url, name: file.name, size: file.size });
  };

  const clearDraftPhoto = () => {
    setDraftPhoto(null);
    setAttachError('');
  };

  const handleNewChat = () => {
    activeSessionRef.current += 1;
    setMessages([]);
    setInput('');
    setDraftPhoto(null);
    setAttachError('');
    setIsTyping(false);
  };

  const submitMessage = async (overrideText = null) => {
    if (isTyping) return;
    const text = (overrideText !== null ? overrideText : input).trim();
    const attached = overrideText !== null ? null : draftPhoto;
    if (!text && !attached) return;

    const sessionId = activeSessionRef.current;
    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      photo: attached
        ? { url: attached.url, name: attached.name, size: attached.size }
        : null,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (overrideText === null) {
      setInput('');
      setDraftPhoto(null);
      setAttachError('');
    }
    setIsTyping(true);

    try {
      let analysisResult = null;
      let restoreResult = null;
      let restoredUrl = '';

      if (attached?.file) {
        analysisResult = await analyzeImage(attached.file);
        restoreResult = await restoreImage(attached.file, {
          length: analysisResult.lengthPx,
          angle: analysisResult.directionDeg,
        });
        try {
          restoredUrl = await renderRestoredDataUrl(attached.url);
        } catch {
          restoredUrl = attached.url;
        }
      }

      const res = await sendMessage(nextHistory, analysisResult);
      if (activeSessionRef.current !== sessionId) return;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          label: res.label || DEMO_REPLY_LABEL,
          photoResult: attached
            ? {
                photo: { url: attached.url, name: attached.name, size: attached.size },
                restoredUrl,
                analysis: analysisResult,
                restore: restoreResult,
              }
            : null,
        },
      ]);
    } catch (err) {
      if (activeSessionRef.current !== sessionId) return;
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err?.message || 'Could not process your request right now.',
          label: DEMO_REPLY_LABEL,
        },
      ]);
    } finally {
      if (activeSessionRef.current === sessionId) {
        setIsTyping(false);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  const canSend = (input.trim().length > 0 || Boolean(draftPhoto)) && !isTyping;

  return (
    <div className="min-h-screen bg-white text-[#111111] md:h-screen md:overflow-hidden">
      <DashboardSidebar
        activePage="assistant"
        onGoRestore={() => onGoRestore()}
        onGoAnalyzer={() => onGoAnalyzer()}
        onOpenAssistant={() => {}}
        onBackHome={onBackHome}
        mobileActionLabel="New chat"
        onMobileActionClick={handleNewChat}
      />

      <main className="flex min-h-[calc(100vh-57px)] flex-col md:h-screen md:pl-[240px]">
        <div className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col overflow-hidden px-5 pt-7 pb-5 sm:px-8 sm:pt-9 sm:pb-6 lg:px-10">
          {/* Top Header */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO, delay: 0 }}
            className="flex shrink-0 flex-col gap-4 pb-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111]">
                  Assistant
                </h1>
                <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                  {DEMO_REPLY_LABEL}
                </span>
              </div>
              <p className="mt-1 text-sm text-neutral-500">
                Motion blur help for photographers
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={handleNewChat}
              className="hidden sm:inline-flex items-center gap-2 self-start rounded-[16px] border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-[#111111] shadow-[0_6px_18px_-6px_rgba(17,17,17,0.10)] transition-colors hover:bg-neutral-50 cursor-pointer"
            >
              <MessageSquarePlus className="h-4 w-4 text-[#111111]" />
              <span>New chat</span>
            </motion.button>
          </motion.div>

          {/* Chat Panel Container */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO, delay: 0.16 }}
            className="flex min-h-0 flex-1 flex-col rounded-[16px] border border-neutral-200 bg-white shadow-[0_14px_34px_-14px_rgba(17,17,17,0.10)]"
          >
            {/* Scrollable Messages / Empty State */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7">
              {messages.length === 0 ? (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center">
                  <motion.div
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: EASE_OUT_EXPO, delay: 0.08 }}
                    className="grid w-full max-w-[740px] grid-cols-1 gap-4 sm:grid-cols-2"
                  >
                    {STARTER_CARDS.map((question) => (
                      <motion.button
                        key={question}
                        type="button"
                        data-cursor-card
                        whileHover={reduce ? undefined : { y: -4 }}
                        whileTap={reduce ? undefined : { scale: 0.97 }}
                        transition={{ duration: 0.2 }}
                        onClick={() => submitMessage(question)}
                        style={{ background: GRADIENT_BG }}
                        className="rounded-[16px] p-5 text-left text-sm sm:text-base font-semibold text-white shadow-[0_12px_28px_-12px_rgba(17,17,17,0.22)] transition-opacity hover:opacity-95 cursor-pointer"
                      >
                        {question}
                      </motion.button>
                    ))}
                  </motion.div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <motion.div
                        key={msg.id}
                        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                        className={`flex flex-col ${
                          isUser ? 'items-end' : 'items-start'
                        }`}
                      >
                        {isUser ? (
                          <div
                            style={{ background: GRADIENT_BG }}
                            className="max-w-[85%] sm:max-w-[72%] rounded-[16px] px-4 py-3 text-sm text-white shadow-[0_8px_20px_-10px_rgba(17,17,17,0.22)]"
                          >
                            {msg.photo && (
                              <div className="mb-2 overflow-hidden rounded-[12px] bg-black/20">
                                <img
                                  src={msg.photo.url}
                                  alt={msg.photo.name}
                                  className="max-h-48 w-full object-cover"
                                />
                                <p className="truncate px-2.5 py-1 text-[11px] text-white/90">
                                  {msg.photo.name}
                                </p>
                              </div>
                            )}
                            {msg.text && (
                              <p className="whitespace-pre-wrap leading-relaxed">
                                {msg.text}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="max-w-[90%] sm:max-w-[76%] space-y-3">
                            <div className="rounded-[16px] border border-neutral-200 bg-neutral-100 px-4 py-3 text-sm text-[#111111]">
                              <div className="mb-1 flex items-center gap-2">
                                <span className="rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                                  {msg.label || DEMO_REPLY_LABEL}
                                </span>
                              </div>
                              <p className="whitespace-pre-wrap leading-relaxed">
                                {msg.text}
                              </p>
                            </div>

                            {msg.photoResult && (
                              <motion.div
                                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                                className="rounded-[16px] border border-neutral-200 bg-white p-4 shadow-[0_10px_24px_-12px_rgba(17,17,17,0.12)]"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-[#111111]">
                                    Photo check · {msg.photoResult.photo.name}
                                  </span>
                                  <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                                    {DEMO_REPLY_LABEL}
                                  </span>
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                  <div className="rounded-[12px] border border-neutral-200 bg-neutral-50 p-2.5">
                                    <p className="text-[10px] text-neutral-500">Blur score</p>
                                    <p className="mt-0.5 text-sm font-semibold text-[#111111]">
                                      {msg.photoResult.analysis.blurScore}/100
                                    </p>
                                  </div>
                                  <div className="rounded-[12px] border border-neutral-200 bg-neutral-50 p-2.5">
                                    <p className="text-[10px] text-neutral-500">Blur type</p>
                                    <p className="mt-0.5 truncate text-sm font-semibold text-[#111111]">
                                      {msg.photoResult.analysis.blurType}
                                    </p>
                                  </div>
                                  <div className="rounded-[12px] border border-neutral-200 bg-neutral-50 p-2.5">
                                    <p className="text-[10px] text-neutral-500">Direction &amp; length</p>
                                    <p className="mt-0.5 text-sm font-semibold text-[#111111]">
                                      {msg.photoResult.analysis.directionDeg}° ·{' '}
                                      {msg.photoResult.analysis.lengthPx}px
                                    </p>
                                  </div>
                                  <div className="rounded-[12px] border border-neutral-200 bg-neutral-50 p-2.5">
                                    <p className="text-[10px] text-neutral-500">Restore status</p>
                                    <p className="mt-0.5 text-sm font-semibold text-[#111111]">
                                      {msg.photoResult.restore.confidence}% ready
                                    </p>
                                  </div>
                                </div>

                                <p className="mt-3 text-xs leading-relaxed text-neutral-600">
                                  {msg.photoResult.restore.summary}
                                </p>

                                <div className="mt-4 flex flex-wrap gap-2.5">
                                  <motion.button
                                    type="button"
                                    whileTap={reduce ? undefined : { scale: 0.97 }}
                                    transition={{ duration: 0.2 }}
                                    onClick={() =>
                                      onGoAnalyzer(
                                        msg.photoResult.photo,
                                        msg.photoResult.analysis
                                      )
                                    }
                                    style={{ background: GRADIENT_BG }}
                                    className="inline-flex items-center gap-1.5 rounded-[16px] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:opacity-95"
                                  >
                                    <ScanSearch className="h-3.5 w-3.5" />
                                    <span>Open in Analyzer</span>
                                  </motion.button>

                                  <motion.button
                                    type="button"
                                    whileTap={reduce ? undefined : { scale: 0.97 }}
                                    transition={{ duration: 0.2 }}
                                    onClick={() =>
                                      onGoRestore(
                                        msg.photoResult.photo,
                                        msg.photoResult.analysis
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-[16px] border-[1.5px] border-[#111111] bg-white px-4 py-2 text-xs font-semibold text-[#111111] cursor-pointer hover:bg-neutral-50"
                                  >
                                    <Wand2 className="h-3.5 w-3.5" />
                                    <span>Open in Restore</span>
                                  </motion.button>
                                </div>
                              </motion.div>
                            )}
                          </div>
                        )}
                      </motion.div>
                    );
                  })}

                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2 }}
                      className="flex items-start"
                    >
                      <div className="inline-flex items-center gap-1.5 rounded-[16px] border border-neutral-200 bg-neutral-100 px-4 py-3">
                        {[0, 1, 2].map((dotIdx) => (
                          <motion.span
                            key={dotIdx}
                            className="h-2 w-2 rounded-full bg-neutral-400"
                            animate={
                              reduce
                                ? { opacity: [0.35, 1, 0.35] }
                                : { y: [0, -5, 0] }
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

                  <div ref={bottomRef} />
                </div>
              )}
            </div>

            {/* Bottom Fixed Input Bar */}
            <div className="sticky bottom-0 shrink-0 rounded-b-[16px] border-t border-neutral-200 bg-white p-4 sm:p-5">
              {attachError && (
                <p className="mb-3 rounded-[16px] border border-neutral-300 bg-neutral-100 px-3.5 py-2 text-xs font-medium text-[#111111]">
                  {attachError}
                </p>
              )}

              {draftPhoto && (
                <div className="mb-3 inline-flex items-center gap-2.5 rounded-[16px] border border-neutral-200 bg-neutral-50 p-2 pr-3">
                  <img
                    src={draftPhoto.url}
                    alt={draftPhoto.name}
                    className="h-10 w-10 rounded-[10px] object-cover"
                  />
                  <div className="min-w-0 max-w-[200px]">
                    <p className="truncate text-xs font-medium text-[#111111]">
                      {draftPhoto.name}
                    </p>
                    <p className="text-[10px] text-neutral-500">Attached photo</p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                    transition={{ duration: 0.2 }}
                    onClick={clearDraftPhoto}
                    aria-label="Remove attached photo"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-200 hover:text-[#111111] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              )}

              <div className="flex items-end gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleAttachFile(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <motion.button
                  type="button"
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach photo"
                  title="Attach photo (JPG, PNG, WEBP, max 10MB)"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] border border-neutral-200 bg-white text-[#111111] transition-colors hover:bg-neutral-50 cursor-pointer"
                >
                  <Paperclip className="h-4 w-4" />
                </motion.button>

                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about shutter speed, panning, or attach a blurry photo..."
                  className="max-h-32 min-h-[44px] flex-1 resize-none rounded-[16px] border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-[#111111] placeholder:text-neutral-400 focus:border-[#8B5CF6] focus:bg-white focus:outline-none"
                />

                <motion.button
                  type="button"
                  whileTap={canSend && !reduce ? { scale: 0.97 } : undefined}
                  transition={{ duration: 0.2 }}
                  onClick={() => submitMessage()}
                  disabled={!canSend}
                  aria-label="Send message"
                  style={{ background: GRADIENT_BG }}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] text-white transition-opacity ${
                    canSend
                      ? 'cursor-pointer hover:opacity-95'
                      : 'cursor-not-allowed opacity-40'
                  }`}
                >
                  <Send className="h-4 w-4" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
