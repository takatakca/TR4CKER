'use client';

// TR4CKER's own help bubble for its public pages: small, bottom right, never over the page's buttons or fields
// (PublicFrame leaves room below the content, and the bubble steps aside while a button or field passes under it).
// Opens a short panel; Escape or the close button hides it.
import { useEffect, useRef, useState } from 'react';

const ACTIONS = 'button:not([data-help]), a[href], input, textarea, select, label';

export function HelpBubble({ label, close, title, items }: { label: string; close: string; title: string; items: Array<[string, string]> }) {
  const [open, setOpen] = useState(false);
  const [aside, setAside] = useState(false);
  const me = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const shut = () => { setOpen(false); me.current?.focus(); };
  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const b = me.current?.getBoundingClientRect();
        if (!b) return;
        const hit = [...document.querySelectorAll<HTMLElement>(ACTIONS)].some((el) => {
          if (el.closest('[data-help]')) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.left < b.right + 6 && r.right > b.left - 6 && r.top < b.bottom + 6 && r.bottom > b.top - 6;
        });
        setAside(hit);
      });
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    const mo = new MutationObserver(check);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', check); window.removeEventListener('resize', check); mo.disconnect(); };
  }, []);
  useEffect(() => {
    if (!open) return;
    closer.current?.focus(); // the panel sits before the button in the page: bring the keyboard into it
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); me.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const edge = { position: 'fixed' as const, right: 'calc(12px + env(safe-area-inset-right))', bottom: 'calc(12px + env(safe-area-inset-bottom))', zIndex: 50 };
  return (
    <>
      {open && (
        <div data-help role="dialog" aria-modal="false" aria-label={title} style={{ ...edge, bottom: 'calc(60px + env(safe-area-inset-bottom))', width: 'min(320px, calc(100vw - 24px))', maxHeight: '60vh', overflowY: 'auto', padding: '14px 16px', borderRadius: 14, border: '1px solid var(--line-strong)', background: 'var(--midnight)', boxShadow: '0 12px 32px rgba(0,0,0,.45)', fontSize: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <strong>{title}</strong>
            <button ref={closer} type="button" className="ghost" onClick={shut} aria-label={close} style={{ minHeight: 32, padding: '2px 10px' }}>×</button>
          </div>
          {items.map(([q, a]) => <div key={q} style={{ marginTop: 10 }}><div style={{ fontWeight: 700 }}>{q}</div><div className="muted">{a}</div></div>)}
        </div>
      )}
      <button ref={me} data-help type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}
        tabIndex={aside && !open ? -1 : 0} aria-hidden={aside && !open ? true : undefined}
        style={{ ...edge, width: 40, height: 40, minHeight: 40, padding: 0, borderRadius: '50%', fontSize: 18, fontWeight: 800, lineHeight: 1, opacity: open ? 1 : aside ? 0 : 0.85, pointerEvents: aside && !open ? 'none' : 'auto', transition: 'opacity .15s', boxShadow: '0 6px 18px rgba(0,0,0,.35)' }}>?</button>
    </>
  );
}
