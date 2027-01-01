'use client';

// Once the delivery has arrived: a window that offers the business's Clover tip link, once. Closing it is remembered
// in this browser only; the link stays on the page below.
import { useEffect, useRef, useState } from 'react';
import { tr, type PLang } from '@/lib/domain/public-i18n';

export function TipPrompt({ lang, id, url }: { lang: PLang; id: string; url: string }) {
  const t = (fr: string, en: string, es: string) => tr(lang, fr, en, es);
  const [open, setOpen] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  const key = `tr4cker-tip:${id}`;
  useEffect(() => {
    try { if (localStorage.getItem(key)) return; } catch { /* shown this visit */ }
    setOpen(true);
  }, [key]);
  useEffect(() => { if (open) link.current?.focus(); }, [open]);
  function close() {
    try { localStorage.setItem(key, '1'); } catch { /* this visit only */ }
    setOpen(false);
  }
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="tip-title" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(3,8,18,.82)', display: 'grid', placeItems: 'center', padding: 20 }}>
      <div className="card" style={{ maxWidth: 380, width: '100%', padding: 24, textAlign: 'center' }}>
        <p id="tip-title" style={{ fontSize: 22, fontWeight: 800 }}>{t('Votre commande est arrivée. Un pourboire pour le service ?', 'Your order has arrived. A tip for the service?', 'Su pedido llegó. ¿Una propina por el servicio?')}</p>
        <p><a ref={link} className="btn" href={url} target="_blank" rel="noopener noreferrer" onClick={close}>{t('Laisser un pourboire', 'Leave a tip', 'Dejar propina')}</a></p>
        <p className="muted small">{t('Le paiement se fait sur la page Clover du restaurant. Rien n’est obligatoire.', 'You pay on the restaurant’s Clover page. Nothing is required.', 'El pago se hace en la página Clover del restaurante. No es obligatorio.')}</p>
        <p><button type="button" className="ghost" onClick={close}>{t('Non merci', 'No thanks', 'No, gracias')}</button></p>
      </div>
    </div>
  );
}
