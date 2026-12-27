'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { springs } from '@/lib/motion';
import LiveTemplatePreviewModal from '@/components/LiveTemplatePreviewModal';
import TemplateClayIcon from '@/components/TemplateClayIcon';

const INITIAL_MESSAGE = {
  role: 'assistant',
  content: 'What are you celebrating, and who is the gift for? I can help you choose an experience, compare current prices, or find help with a gift link. Hindi and Hinglish are welcome, too.',
  recommendations: [],
};

const QUICK_PROMPTS = [
  { label: 'Birthday gift', message: 'Help me choose a birthday gift.' },
  { label: 'For my partner', message: 'I want a romantic gift for my partner.' },
  { label: 'Compare prices', message: 'What are the current gift prices?' },
  { label: 'Add photos and a note', message: 'How can I personalise a gift with photos and a note?' },
  { label: 'A gift link is missing', message: 'I paid but my gift link has not arrived.' },
];

function AnyaAvatar({ small = false }) {
  return (
    <span className={`anya-avatar${small ? ' anya-avatar-small' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" role="img">
        <circle cx="32" cy="32" r="30" fill="#f6dfcf" />
        <path d="M12 30c0-15 9-24 21-24s21 10 21 25v16H11z" fill="#593d3e" />
        <path d="M18 29c0-10 6-17 14-17s14 7 14 17v9c0 10-6 17-14 17s-14-7-14-17z" fill="#f1c5a8" />
        <path d="M16 30c1-14 9-22 18-22 8 0 15 5 18 15-7-1-12-4-16-9-3 7-10 12-20 16z" fill="#593d3e" />
        <path d="M24 34h2m12 0h2" stroke="#563e39" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M28 43c2 2 6 2 8 0" stroke="#ad635f" strokeWidth="2" strokeLinecap="round" fill="none" />
        <circle cx="47" cy="18" r="4" fill="#d98b84" />
      </svg>
      <i />
    </span>
  );
}

export default function AnyaAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [previewTemplateId, setPreviewTemplateId] = useState(null);
  const [requestError, setRequestError] = useState('');
  const conversationEndRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      wasOpenRef.current = true;
    } else if (wasOpenRef.current) {
      launcherRef.current?.focus();
      wasOpenRef.current = false;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  const sendMessage = async (value) => {
    const content = String(value || '').trim().slice(0, 800);
    if (!content || isSending) return;

    const nextMessages = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    setInput('');
    setRequestError('');
    setIsSending(true);

    try {
      const res = await fetch('/api/anya/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.filter((message) => message.role !== 'assistant' || message !== INITIAL_MESSAGE).slice(-10).map(({ role, content: text }) => ({ role, content: text })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Anya is busy. Please try again in a moment.');
      setMessages((current) => [...current, {
        role: 'assistant',
        content: data.reply || 'I’m here to help. Tell me a little more about what you’re looking for.',
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
      }]);
    } catch (error) {
      setMessages((current) => [...current, {
        role: 'assistant',
        content: 'I’m having trouble reaching my helper just now. You can browse the gifts or contact our team for help.',
        recommendations: [],
      }]);
      setRequestError(error.message || 'Anya is temporarily unavailable.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <div className="anya-widget-root">
        <AnimatePresence>
          {isOpen && (
            <motion.section
              key="anya-chat-panel"
              className="anya-panel"
              id="anya-chat-panel"
              role="dialog"
              aria-label="Chat with Anya"
              aria-modal="false"
              style={{ transformOrigin: 'bottom right' }}
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 15 }}
              transition={springs.smooth}
            >
              <header className="anya-header">
                <AnyaAvatar />
                <div className="anya-header-copy">
                  <div className="anya-title">Anya <span>from LovelyCrafts</span></div>
                  <div className="anya-status"><i /> Gift help in English, Hindi, and Hinglish</div>
                </div>
                <button className="anya-close" type="button" onClick={() => setIsOpen(false)} aria-label="Close Anya chat">×</button>
              </header>

              <div className="anya-messages" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Conversation with Anya">
                {messages.map((message, index) => (
                  <div className={`anya-message-row ${message.role === 'user' ? 'anya-user-row' : ''}`} key={`${index}-${message.role}`}>
                    {message.role === 'assistant' && <AnyaAvatar small />}
                    <div className={`anya-bubble ${message.role === 'user' ? 'anya-user-bubble' : ''}`}>
                      <p>{message.content}</p>
                      {message.recommendations?.length > 0 && (
                        <div className="anya-recommendations" aria-label="Gift recommendations">
                          {message.recommendations.map((item) => (
                            <article className="anya-gift-card" key={item.id}>
                              <div className="anya-gift-art" aria-hidden="true">
                                <TemplateClayIcon templateId={item.id} size={56} />
                                <small>{item.category}</small>
                              </div>
                              <div className="anya-gift-copy">
                                <h3>{item.title}</h3>
                                <strong>₹{item.price}</strong>
                                <div className="anya-gift-actions">
                                  <button type="button" onClick={() => setPreviewTemplateId(item.id)}>Try it</button>
                                  <Link href={`/create?template=${encodeURIComponent(item.id)}`} onClick={() => setIsOpen(false)}>Make it</Link>
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {messages.length === 1 && (
                  <div className="anya-quick-prompts" aria-label="Suggested questions">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button type="button" key={prompt.label} disabled={isSending} onClick={() => sendMessage(prompt.message)}>{prompt.label}</button>
                    ))}
                  </div>
                )}

                {isSending && <div className="anya-typing"><AnyaAvatar small /><span>Anya is typing<span className="anya-dots">…</span></span></div>}
                {requestError && <p className="anya-error" role="status">{requestError}</p>}
                <div ref={conversationEndRef} />
              </div>

              <div className="anya-composer-wrap">
                <form className="anya-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(input); }}>
                  <label className="anya-sr-only" htmlFor="anya-message-input">Message Anya</label>
                  <input
                    id="anya-message-input"
                    ref={inputRef}
                    value={input}
                    maxLength={800}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Tell Anya what you’re celebrating"
                    disabled={isSending}
                  />
                  <button type="submit" aria-label="Send message" disabled={!input.trim() || isSending}>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 15V5m0 0L6 9m4-4 4 4" /></svg>
                  </button>
                </form>
                <p className="anya-disclosure">Your message goes to our AI provider. Please don’t share private gift or payment details.</p>
                <div className="anya-footer">Need a person? <Link href="/contact" onClick={() => setIsOpen(false)}>Contact support</Link></div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <motion.button
          ref={launcherRef}
          className={`anya-launcher ${isOpen ? 'anya-launcher-open' : ''}`}
          type="button"
          aria-label={isOpen ? 'Close Anya chat' : 'Chat with Anya, your gift helper'}
          aria-expanded={isOpen}
          aria-controls="anya-chat-panel"
          aria-haspopup="dialog"
          onClick={() => setIsOpen((open) => !open)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={springs.snappy}
        >
          {isOpen ? '×' : <><AnyaAvatar small /><span className="anya-launcher-label">Ask Anya</span></>}
        </motion.button>
      </div>

      {previewTemplateId && <LiveTemplatePreviewModal templateId={previewTemplateId} onClose={() => setPreviewTemplateId(null)} />}

      <style jsx global>{`
        .anya-widget-root {
          --anya-ink: #342c28;
          --anya-secondary: #62564f;
          --anya-muted: #756b64;
          --anya-border: #e8dfd5;
          --anya-paper: #fffdf9;
          position: fixed;
          z-index: 1200;
          right: 24px;
          bottom: 24px;
          color: var(--anya-ink);
          font-family: Inter, system-ui, sans-serif;
        }
        .anya-panel {
          width: min(392px, calc(100vw - 32px));
          height: min(640px, calc(100dvh - 120px));
          min-height: min(420px, calc(100dvh - 120px));
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid var(--anya-border);
          border-radius: 20px;
          background: var(--anya-paper);
          box-shadow: 0 8px 24px rgba(47, 34, 21, .12);
        }
        .anya-header {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          border-bottom: 1px solid var(--anya-border);
          background: #f7f4ee;
          flex: none;
        }
        .anya-avatar {
          width: 48px;
          height: 48px;
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex: none;
          overflow: hidden;
          border: 2px solid #fff;
          border-radius: 50%;
          background: #f1e5d9;
        }
        .anya-avatar svg { width: 100%; height: 100%; }
        .anya-avatar i {
          position: absolute;
          right: 0;
          bottom: 0;
          width: 10px;
          height: 10px;
          border: 2px solid #fff;
          border-radius: 50%;
          background: #43815f;
        }
        .anya-avatar-small { width: 30px; height: 30px; border-width: 1px; }
        .anya-avatar-small i { width: 8px; height: 8px; border-width: 1px; }
        .anya-header-copy { min-width: 0; flex: 1; }
        .anya-title { color: var(--anya-ink); font: 600 18px/24px Georgia, serif; }
        .anya-title span { margin-left: 4px; color: var(--anya-secondary); font: 400 13px/20px Inter, system-ui, sans-serif; }
        .anya-status { display: flex; align-items: center; gap: 8px; margin-top: 4px; color: var(--anya-secondary); font-size: 12px; line-height: 16px; }
        .anya-status i { width: 7px; height: 7px; border-radius: 50%; background: #43815f; }
        .anya-close {
          width: 36px;
          height: 36px;
          flex: none;
          border: 1px solid var(--anya-border);
          border-radius: 9px;
          background: #fffdf9;
          color: var(--anya-ink);
          font: 400 24px/1 Inter, system-ui, sans-serif;
          cursor: pointer;
        }
        .anya-messages { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 16px; background: var(--anya-paper); }
        .anya-message-row { display: flex; align-items: flex-end; gap: 8px; margin: 0 0 12px; }
        .anya-user-row { justify-content: flex-end; }
        .anya-bubble {
          max-width: 88%;
          padding: 12px;
          border: 1px solid var(--anya-border);
          border-radius: 14px 14px 14px 4px;
          background: #fff;
        }
        .anya-bubble p { margin: 0; color: var(--anya-ink); font-size: 14px; line-height: 21px; white-space: pre-wrap; overflow-wrap: anywhere; }
        .anya-user-bubble { max-width: 88%; border-color: #8d303a; border-radius: 14px 14px 4px 14px; background: #8d303a; }
        .anya-user-bubble p { color: #fff; }
        .anya-quick-prompts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding-left: 38px; margin: 4px 0 16px; }
        .anya-quick-prompts button {
          min-height: 40px;
          padding: 8px 10px;
          border: 1px solid var(--anya-border);
          border-radius: 9px;
          background: #fff;
          color: var(--anya-secondary);
          font: 500 12px/16px Inter, system-ui, sans-serif;
          text-align: left;
          cursor: pointer;
          transition: background-color .16s ease, border-color .16s ease;
        }
        .anya-quick-prompts button:last-child { grid-column: 1 / -1; }
        .anya-quick-prompts button:hover { border-color: #c7b6a8; background: #f7f4ee; }
        .anya-quick-prompts button:disabled { opacity: .55; cursor: wait; }
        .anya-typing { display: flex; align-items: center; gap: 8px; color: var(--anya-muted); font-size: 12px; }
        .anya-dots { display: inline-block; animation: anya-dots 1s steps(3, end) infinite; }
        @keyframes anya-dots { 0%, 20% { opacity: .25; } 70%, 100% { opacity: 1; } }
        .anya-error { margin: 8px 0 0 38px; color: #8c3f3c; font-size: 12px; }
        .anya-recommendations { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin-top: 12px; }
        .anya-gift-card { min-width: 0; overflow: hidden; border: 1px solid var(--anya-border); border-radius: 12px; background: #fff; }
        .anya-gift-art { height: 80px; display: flex; align-items: center; justify-content: center; gap: 8px; background: #f7f4ee; color: var(--anya-secondary); }
        .anya-gift-art small { font-size: 11px; line-height: 16px; }
        .anya-gift-copy { padding: 12px; }
        .anya-gift-copy h3 { min-height: 40px; margin: 0 0 4px; color: var(--anya-ink); font: 500 13px/20px Inter, system-ui, sans-serif; }
        .anya-gift-copy strong { color: var(--anya-ink); font-size: 14px; font-variant-numeric: tabular-nums; }
        .anya-gift-actions { display: flex; gap: 8px; margin-top: 12px; }
        .anya-gift-actions button, .anya-gift-actions a {
          display: flex;
          flex: 1;
          justify-content: center;
          align-items: center;
          min-height: 36px;
          padding: 8px;
          border: 1px solid var(--anya-border);
          border-radius: 8px;
          background: #f7f4ee;
          color: var(--anya-ink);
          font: 500 12px/16px Inter, system-ui, sans-serif;
          text-decoration: none;
          cursor: pointer;
          transition: background-color .16s ease, border-color .16s ease;
        }
        .anya-gift-actions button:hover { border-color: #c7b6a8; background: #efe9df; }
        .anya-gift-actions a { border-color: #8d303a; background: #8d303a; color: #fff; }
        .anya-gift-actions a:hover { border-color: #74252e; background: #74252e; }
        .anya-composer-wrap { flex: none; padding: 12px 16px 12px; border-top: 1px solid var(--anya-border); background: #fffdf9; }
        .anya-composer { display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 4px 5px 4px 12px; border: 1px solid #d9cec3; border-radius: 10px; background: #fff; }
        .anya-composer:focus-within { border-color: #8d303a; box-shadow: 0 0 0 3px rgba(141, 48, 58, .14); }
        .anya-composer input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--anya-ink); font: 400 14px/20px Inter, system-ui, sans-serif; }
        .anya-composer input::placeholder { color: var(--anya-muted); }
        .anya-composer button { width: 36px; height: 36px; display: grid; place-items: center; border: 0; border-radius: 8px; background: #8d303a; color: #fff; cursor: pointer; }
        .anya-composer button svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
        .anya-composer button:disabled { background: #c9c3be; cursor: not-allowed; }
        .anya-disclosure { margin: 8px 0 4px; color: var(--anya-muted); font-size: 11px; line-height: 16px; text-align: left; }
        .anya-footer { color: var(--anya-secondary); font-size: 12px; line-height: 16px; }
        .anya-footer a { color: #74252e; text-decoration: underline; text-underline-offset: 2px; }
        .anya-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
        .anya-widget-root button:focus-visible, .anya-widget-root a:focus-visible, .anya-widget-root input:focus-visible { outline: 3px solid #8d303a; outline-offset: 2px; }
        .anya-launcher {
          min-height: 56px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin: 12px 0 0 auto;
          padding: 6px 12px;
          border: 1px solid #74252e;
          border-radius: 12px;
          background: #8d303a;
          color: #fff;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(47, 34, 21, .16);
        }
        .anya-launcher:hover { background: #74252e; }
        .anya-launcher .anya-avatar { width: 40px; height: 40px; }
        .anya-launcher-label { color: #fff; font: 500 14px/20px Inter, system-ui, sans-serif; }
        .anya-launcher-open { width: 44px; min-width: 44px; min-height: 44px; height: 44px; margin-top: 12px; padding: 0; border-radius: 10px; font-size: 24px; }
        @media (max-width: 600px) {
          .anya-widget-root { right: 12px; bottom: calc(82px + env(safe-area-inset-bottom)); }
          .anya-panel { width: calc(100vw - 24px); height: min(620px, calc(100dvh - 160px)); min-height: min(390px, calc(100dvh - 160px)); border-radius: 18px; }
          .anya-header { padding: 12px; }
          .anya-messages { padding: 12px; }
          .anya-quick-prompts { padding-left: 0; }
          .anya-composer-wrap { padding: 12px; }
          .anya-launcher { min-height: 52px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .anya-dots { animation: none; }
          .anya-quick-prompts button, .anya-gift-actions button, .anya-gift-actions a { transition: none; }
        }
      `}</style>
    </>
  );
}
