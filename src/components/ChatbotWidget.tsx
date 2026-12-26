import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Mail, MessageCircle, Send, X } from 'lucide-react';
import { Logo } from './Logo';
import { HAS_TURNSTILE_SITE_KEY, TurnstileWidget } from './TurnstileWidget';
import {
  getPersonalizedWelcomeMessage,
  matchLocalKB,
  QUICK_REPLY_CHIPS,
} from '../data/chatbotKB';
import { SITE } from '../data/site';
import { submitLead, wakeBackendHealth } from '../lib/leads';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
  showHumanActions?: boolean;
}

type LeadCaptureStep = 'idle' | 'awaiting-name' | 'awaiting-contact' | 'awaiting-verify';

function formatTime() {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ChatbotWidget({
  offerExpired = false,
  onContactClick,
}: {
  offerExpired?: boolean;
  onContactClick?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [leadStep, setLeadStep] = useState<LeadCaptureStep>('idle');
  const [leadDraft, setLeadDraft] = useState({ name: '', interest: '', email: '', phone: '' });
  const [chatCaptchaToken, setChatCaptchaToken] = useState('');
  const [chatCaptchaResetCount, setChatCaptchaResetCount] = useState(0);
  const [chatError, setChatError] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text: getPersonalizedWelcomeMessage(),
      time: formatTime(),
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const launcherBtnRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const listEndRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // Move focus to input on open, and restore focus to launcher on close
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(timer);
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const timer = window.setTimeout(() => {
        launcherBtnRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  // Escape closes dialog and Tab stays trapped inside chat panel while open
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Auto-scroll to latest message
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, isOpen]);

  const appendMessage = (
    sender: 'bot' | 'user',
    text: string,
    extra?: Partial<ChatMessage>
  ) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender,
        text,
        time: formatTime(),
        ...extra,
      },
    ]);
  };

  async function sendUserMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || isTyping || chatSending) return;

    setInput('');
    appendMessage('user', text);

    // Cancel any lingering verification banner if the user resumes chatting
    if (leadStep === 'awaiting-verify') {
      setLeadStep('idle');
      setChatError('');
      setChatCaptchaToken('');
    }

    // Handle "Talk to a human" directly
    if (text.toLowerCase() === 'talk to a human') {
      setLeadStep('idle');
      setIsTyping(true);
      window.setTimeout(() => {
        setIsTyping(false);
        appendMessage(
          'bot',
          `Submit your enquiry via our Contact Form below or email ${SITE.contact.email}, and ${SITE.founder.name} will contact you personally on WhatsApp or email.`,
          { showHumanActions: true }
        );
      }, 350);
      return;
    }

    // Lead capture state machine (avoid capturing follow-up questions as a person's name)
    if (leadStep === 'awaiting-name') {
      const looksLikeQuestion =
        text.includes('?') ||
        text.split(/\s+/).length > 4 ||
        !matchLocalKB(text, offerExpired).isFallback;

      if (!looksLikeQuestion) {
        setLeadDraft((prev) => ({ ...prev, name: text }));
        setLeadStep('awaiting-contact');
        setIsTyping(true);
        window.setTimeout(() => {
          setIsTyping(false);
          appendMessage(
            'bot',
            `Nice to meet you, ${text}! What's the best email or WhatsApp number to send your custom quote?`
          );
        }, 350);
        return;
      }

      // User asked a follow-up question instead of entering a name; answer it normally
      setLeadStep('idle');
    }

    if (leadStep === 'awaiting-contact') {
      const emailMatch = text.match(/[^\s@]+@[^\s@]+\.[^\s@]+/);
      const phoneMatch = text.match(/\+?[0-9][0-9\s-]{7,18}/);

      if (!emailMatch) {
        if (!phoneMatch && (!matchLocalKB(text, offerExpired).isFallback || text.includes('?'))) {
          setLeadStep('idle');
        } else {
          if (phoneMatch) {
            const compactPhone = phoneMatch[0].replace(/[\s()-]/g, '');
            const e164Candidate = /^[6-9]\d{9}$/.test(compactPhone)
              ? `+91${compactPhone}`
              : compactPhone;
            setLeadDraft((prev) => ({ ...prev, phone: e164Candidate }));
          }
          setIsTyping(true);
          window.setTimeout(() => {
            setIsTyping(false);
            appendMessage(
              'bot',
              'Could you please share a valid email address so we can send your custom quote?'
            );
          }, 300);
          return;
        }
      } else {
        const compactPhone = phoneMatch ? phoneMatch[0].replace(/[\s()-]/g, '') : '';
        const e164Candidate =
          compactPhone && /^[6-9]\d{9}$/.test(compactPhone)
            ? `+91${compactPhone}`
            : compactPhone;

        setLeadDraft((prev) => ({
          ...prev,
          email: emailMatch[0],
          phone: prev.phone || e164Candidate,
        }));
        setChatError('');
        setChatCaptchaToken('');
        setChatCaptchaResetCount((n) => n + 1);
        setLeadStep('awaiting-verify');
        appendMessage(
          'bot',
          `Thanks, ${leadDraft.name}! Click "Send Quote Request" below to finish.`
        );
        return;
      }
    }

    setIsTyping(true);

    // Optional external LLM endpoint upgrade via VITE_CHAT_API_URL (no secret keys on client)
    const apiUrl = import.meta.env.VITE_CHAT_API_URL;
    if (apiUrl) {
      try {
        const res = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [...messages, { sender: 'user', text }],
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { reply?: string };
          if (data.reply) {
            setIsTyping(false);
            appendMessage('bot', data.reply);
            return;
          }
        }
      } catch {
        // Fall back silently to local knowledge base
      }
    }

    const kbResult = matchLocalKB(text, offerExpired);
    window.setTimeout(() => {
      setIsTyping(false);
      appendMessage('bot', kbResult.reply, {
        showHumanActions: kbResult.isFallback,
      });

      if (kbResult.triggersLeadCapture) {
        setLeadDraft({ name: '', interest: text, email: '', phone: '' });
        setLeadStep('awaiting-name');
        window.setTimeout(() => {
          appendMessage(
            'bot',
            "To prepare a custom quote, what's your name?"
          );
        }, 350);
      }
    }, 450);
  }

  return (
    <>
      {/* Fixed Global Contact + Chatbot Floating Controls */}
      <motion.div
        initial={prefersReducedMotion ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.4 }}
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 drop-shadow-[0_12px_24px_rgba(0,0,0,0.55)]"
      >
        {!isOpen ? (
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={() => {
                wakeBackendHealth();
                onContactClick?.();
              }}
              aria-label="Contact Me — open contact form"
              className="contact-btn h-12 sm:h-14 px-5 sm:px-7 rounded-full inline-flex items-center justify-center gap-2 text-white font-medium uppercase tracking-widest text-[11px] sm:text-sm hover:scale-[1.03] active:scale-[0.98] transition-transform duration-200 select-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C0C0C] cursor-pointer"
            >
              <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Contact Me</span>
            </button>

            <div className="relative shrink-0">
              {!prefersReducedMotion ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full animate-ping opacity-35 bg-[#B600A8]"
                />
              ) : null}
              <button
                ref={launcherBtnRef}
                type="button"
                onClick={() => {
                  wakeBackendHealth();
                  setIsOpen(true);
                }}
                aria-label="Open Sutravia Assistant chat"
                className="contact-btn relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C0C0C] cursor-pointer"
              >
                <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>
          </div>
        ) : null}
      </motion.div>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Sutravia Assistant"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 20, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.96 }
            }
            transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
            className="fixed z-50 bottom-5 right-5 w-[92vw] max-w-[380px] h-[70vh] max-h-[560px] max-sm:inset-3 max-sm:w-auto max-sm:h-auto max-sm:max-w-none max-sm:max-h-none rounded-[28px] bg-[#0C0C0C] border border-[#D7E2EA]/30 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#D7E2EA]/15 bg-[#111111]">
              <div className="flex items-center gap-3">
                <Logo variant="icon" className="h-8 w-8" />
                <div>
                  <h3 className="text-sm font-semibold text-[#D7E2EA] leading-tight">
                    Sutravia Assistant
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#14998F]/40"
                      aria-hidden="true"
                    />
                    <span className="text-[11px] text-[#D7E2EA]/70">Online</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#D7E2EA]/75 hover:text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'sutravia-gradient text-white rounded-br-sm'
                        : 'bg-[#1A1A1A] text-[#D7E2EA] border border-[#D7E2EA]/10 rounded-bl-sm'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {msg.showHumanActions ? (
                      <div className="flex flex-wrap gap-2 mt-2.5">
                        <a
                          href="#contact"
                          onClick={(e) => {
                            e.preventDefault();
                            setIsOpen(false);
                            onContactClick?.();
                          }}
                          className="inline-flex items-center rounded-full border border-[#D7E2EA]/35 px-3 py-1 text-xs font-medium text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
                        >
                          Open Contact Form
                        </a>
                      </div>
                    ) : null}
                  </div>
                  <span className="text-[10px] text-[#D7E2EA]/40 mt-1 px-1">
                    {msg.time}
                  </span>
                </div>
              ))}

              {isTyping ? (
                <div className="flex items-start">
                  <div className="bg-[#1A1A1A] border border-[#D7E2EA]/10 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D7E2EA]/60 animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#D7E2EA]/60 animate-bounce"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#D7E2EA]/60 animate-bounce"
                      style={{ animationDelay: '0.3s' }}
                    />
                  </div>
                </div>
              ) : null}

              <div ref={listEndRef} />
            </div>

            {leadStep === 'awaiting-verify' && (
              <div className="px-3 py-3 border-t border-[#D7E2EA]/15 bg-[#111111] space-y-2">
                <TurnstileWidget
                  onToken={setChatCaptchaToken}
                  onExpire={() => setChatCaptchaToken('')}
                  resetCounter={chatCaptchaResetCount}
                />
                {chatError && (
                  <p role="alert" className="text-xs text-[#FF7A90] text-center">
                    {chatError}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={chatSending}
                    onClick={async () => {
                      if (HAS_TURNSTILE_SITE_KEY && !chatCaptchaToken) {
                        setChatError('Please complete the verification check first.');
                        return;
                      }
                      setChatError('');
                      setChatSending(true);
                      try {
                        const rawPhone = leadDraft.phone.trim();
                        const validE164 = /^\+[1-9]\d{6,14}$/.test(rawPhone)
                          ? rawPhone
                          : undefined;
                        const messageText =
                          !validE164 && rawPhone
                            ? `${leadDraft.interest || 'Chatbot Quote Request'} (Phone: ${rawPhone})`
                            : leadDraft.interest || 'Chatbot Quote Request';

                        await submitLead({
                          name: leadDraft.name || 'Website Visitor',
                          email: leadDraft.email,
                          phone: validE164,
                          service: 'Chatbot Enquiry',
                          message: messageText,
                          captchaToken: chatCaptchaToken || 'dev-local-bypass',
                          source: 'chatbot',
                        });
                        const capturedName = leadDraft.name;
                        const capturedEmail = leadDraft.email;
                        setLeadStep('idle');
                        setLeadDraft({ name: '', interest: '', email: '', phone: '' });
                        setChatCaptchaResetCount((n) => n + 1);
                        appendMessage(
                          'bot',
                          `Got it, ${capturedName}! We've noted your email (${capturedEmail}) and ${SITE.founder.name} will reach out shortly with a custom quote.`,
                          { showHumanActions: true }
                        );
                      } catch (err) {
                        setChatCaptchaResetCount((n) => n + 1);
                        setChatError(
                          err instanceof Error
                            ? err.message
                            : 'Could not send quote request. Please try again.'
                        );
                      } finally {
                        setChatSending(false);
                      }
                    }}
                    className="flex-1 sutravia-gradient rounded-full py-2 px-4 text-xs font-semibold text-white uppercase tracking-wider disabled:opacity-60"
                  >
                    {chatSending ? 'Sending...' : 'Send Quote Request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLeadStep('idle');
                      setLeadDraft({ name: '', interest: '', email: '', phone: '' });
                    }}
                    className="rounded-full border border-[#D7E2EA]/25 px-3 py-2 text-xs text-[#D7E2EA]/75 hover:border-[#D7E2EA]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Quick-reply Chips */}
            <div className="px-3 pb-2 flex flex-wrap gap-1.5 border-t border-[#D7E2EA]/10 pt-2.5 bg-[#0E0E0E]">
              {QUICK_REPLY_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendUserMessage(chip)}
                  className="text-[11px] rounded-full border border-[#D7E2EA]/25 px-2.5 py-1 text-[#D7E2EA]/85 hover:border-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div className="px-3 pb-3 pt-1.5 bg-[#0E0E0E] flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void sendUserMessage(input);
                  }
                }}
                placeholder={
                  leadStep === 'awaiting-name'
                    ? 'Enter your name...'
                    : leadStep === 'awaiting-contact'
                    ? 'Enter email or WhatsApp...'
                    : 'Ask about Web, AI agents or ads...'
                }
                aria-label="Type your message"
                className="flex-1 rounded-full bg-[#161616] border border-[#D7E2EA]/20 focus:border-[#D7E2EA]/60 outline-none px-4 py-2.5 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/40"
              />
              <button
                type="button"
                onClick={() => void sendUserMessage(input)}
                aria-label="Send message"
                className="sutravia-gradient w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 hover:scale-105 active:scale-95 transition-transform"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
