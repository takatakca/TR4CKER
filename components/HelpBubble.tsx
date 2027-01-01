'use client';

// Keep a single help trigger in the tab order. Dock it in the page when its
// floating position would obstruct a control, including a signature or disclosure.
import { useEffect, useId, useRef, useState } from 'react';

const ACTIONS = 'button:not([data-help]), a[href], input, textarea, select, label, canvas, summary, [role="button"]';

export function HelpBubble({ label, close, title, items }: { label: string; close: string; title: string; items: Array<[string, string]> }) {
  const [open, setOpen] = useState(false);
  const [docked, setDocked] = useState(true);
  const panelId = useId();
  const slot = useRef<HTMLSpanElement>(null);
  const footer = useRef<HTMLDivElement>(null);
  const me = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const shut = () => { setOpen(false); me.current?.focus(); };
  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Always measure the fixed slot, even when the button has moved.
        const b = slot.current?.getBoundingClientRect();
        if (!b) return;
        const hit = [...document.querySelectorAll<HTMLElement>(ACTIONS)].some((el) => {
          if (el.closest('[data-help]')) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.left < b.right + 6 && r.right > b.left - 6 && r.top < b.bottom + 6 && r.bottom > b.top - 6;
        });
        const row = footer.current?.getBoundingClientRect();
        const inView = row && row.top >= 0 && row.bottom <= window.innerHeight;
        setDocked(hit || !!inView);
      });
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    document.addEventListener('toggle', check, true);
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check);
    const main = footer.current?.closest('main');
    if (main) resize?.observe(main);
    const mo = new MutationObserver(check);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
      document.removeEventListener('toggle', check, true);
      resize?.disconnect();
      mo.disconnect();
    };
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
        <div id={panelId} data-help role="dialog" aria-modal="false" aria-label={title} style={{ ...edge, bottom: 'calc(60px + env(safe-area-inset-bottom))', width: 'min(320px, calc(100vw - 24px))', maxHeight: '60vh', overflowY: 'auto', overscrollBehavior: 'contain', padding: '14px 16px', borderRadius: 14, border: '1px solid var(--line-strong)', background: 'var(--midnight)', boxShadow: '0 12px 32px rgba(0,0,0,.45)', fontSize: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, position: 'sticky', top: -14, background: 'var(--midnight)', paddingBlock: 6 }}>
            <strong>{title}</strong>
            <button ref={closer} type="button" className="ghost" onClick={shut} aria-label={close} style={{ minHeight: 44, minWidth: 44, padding: '2px 10px' }}>×</button>
          </div>
          {items.map(([q, a]) => <div key={q} style={{ marginTop: 10 }}><div style={{ fontWeight: 700 }}>{q}</div><div className="muted">{a}</div></div>)}
        </div>
      )}
      <span ref={slot} aria-hidden="true" data-help
        style={{ ...edge, width: 44, height: 44, visibility: 'hidden', pointerEvents: 'none' }} />
      <div ref={footer} data-help style={{ display: 'flex', justifyContent: 'flex-end', minHeight: 44, marginTop: 12 }}>
        <button ref={me} data-help type="button" aria-label={label} aria-haspopup="dialog"
          aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen((v) => !v)}
          style={docked
            ? { minHeight: 44, maxWidth: '100%' }
            : { ...edge, width: 44, height: 44, minHeight: 44, padding: 0, borderRadius: '50%', fontSize: 18, fontWeight: 800, lineHeight: 1, boxShadow: '0 6px 18px rgba(0,0,0,.35)' }}>
          <span aria-hidden="true">?</span>{docked && label}
        </button>
      </div>
    </>
  );
}
