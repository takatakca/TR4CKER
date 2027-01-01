'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { pick, type Lang } from '@/lib/core/i18n';

type Feedback = { key: string; status: 'pending' | 'copied' | 'manual' };
type Board = {
  feedback: Feedback | null;
  copy: (key: string, link: HTMLAnchorElement) => void;
  dismiss: () => void;
};
const CopyContext = createContext<Board | null>(null);

// Only one delivery may claim the most recent copy. Keep private URLs out of shared state.
export function DeliveryCopyScope({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const writing = useRef(false);

  useEffect(() => {
    if (feedback?.status !== 'copied') return;
    const timer = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function copy(key: string, link: HTMLAnchorElement) {
    if (writing.current) return;
    writing.current = true;
    setFeedback({ key, status: 'pending' });
    try {
      // Use the browser's resolved address, including when the app supplies a relative href.
      await navigator.clipboard.writeText(link.href);
      setFeedback({ key, status: 'copied' });
    } catch {
      setFeedback({ key, status: 'manual' });
    } finally {
      writing.current = false;
    }
  }

  return (
    <CopyContext.Provider value={{ feedback, copy, dismiss: () => setFeedback(null) }}>
      {children}
    </CopyContext.Provider>
  );
}

export function DeliveryLink({ deliveryId, audience, href, lang, label }: {
  deliveryId: string;
  audience: 'courier' | 'customer';
  href: string;
  lang: Lang;
  label: string;
}) {
  const board = useContext(CopyContext);
  const link = useRef<HTMLAnchorElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const key = deliveryId + ':' + audience;
  const feedback = board?.feedback;
  const status = feedback?.key === key ? feedback.status : null;
  const courier = audience === 'courier';
  const title = courier ? pick(lang, 'Lien livreur', 'Courier link') : pick(lang, 'Lien client', 'Customer link');
  const action = courier ? pick(lang, 'Copier le lien livreur', 'Copy courier link') : pick(lang, 'Copier le lien client', 'Copy customer link');
  const copied = courier ? pick(lang, 'Lien livreur copié', 'Courier link copied') : pick(lang, 'Lien client copié', 'Customer link copied');

  useEffect(() => {
    if (status !== 'manual' || !field.current || !link.current) return;
    field.current.value = link.current.href;
    field.current.focus();
    field.current.select();
  }, [status, href]);

  function close() {
    board?.dismiss();
    button.current?.focus();
  }

  return (
    <div className="no-print" style={{ minWidth: 0, maxWidth: '100%', overflowWrap: 'anywhere' }}>
      <div className="row" style={{ alignItems: 'center', gap: 8 }}>
        <a ref={link} href={href} target="_blank" rel="noopener noreferrer">{title}</a>
        {board && (
          <button ref={button} type="button" className="ghost" aria-label={action + ' · ' + label}
            style={{ minHeight: 44, paddingInline: 12 }} disabled={board.feedback?.status === 'pending'}
            onClick={() => { if (link.current) board.copy(key, link.current); }}>
            {status === 'pending' ? pick(lang, 'Copie…', 'Copying…') : pick(lang, 'Copier', 'Copy')}
          </button>
        )}
      </div>
      <div role="status" aria-live="polite" className="small">
        {status === 'copied' && <span>✓ {copied}</span>}
        {status === 'manual' && <span>{pick(lang, 'Copie automatique indisponible. Copiez le lien sélectionné.', 'Automatic copy unavailable. Copy the selected link.')}</span>}
      </div>
      {status === 'manual' && (
        <div style={{ maxWidth: '22rem', marginTop: 6 }}>
          <input ref={field} type="text" readOnly autoComplete="off" spellCheck={false} dir="ltr"
            aria-label={title + ' · ' + label} onFocus={e => e.currentTarget.select()} onClick={e => e.currentTarget.select()}
            onKeyDown={e => { if (e.key === 'Escape') close(); }} />
          <button type="button" className="ghost" style={{ marginTop: 6 }} onClick={close}>
            {pick(lang, 'Fermer', 'Close')}
          </button>
        </div>
      )}
    </div>
  );
}
