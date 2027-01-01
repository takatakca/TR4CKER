'use client';

import { CutNotice } from './CutNotice';
import { useRef, useState } from 'react';
import { apiError, type PLang } from '@/lib/domain/public-i18n';

// After delivery: stars + comment. 4–5 stars may be sent to the restaurant's Google page; 1–3 stay private.
// French, English or Spanish (2026-12-07).
export function Feedback({ token, lang }: { token: string; lang: PLang }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const t = (fr: string, en: string, es: string) => (lang === 'en' ? en : lang === 'es' ? es : fr);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  async function go() {
    if (sending.current) return;
    sending.current = true; setBusy(true);
    const res = await fetch('/api/track/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, rating, comment }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    sending.current = false; setBusy(false);
    if (!res?.ok) { setErr(res ? apiError(lang, j.error) : t('Réseau indisponible', 'Network unavailable', 'Red no disponible')); return; }
    if (j.redirect) window.location.href = j.redirect; else setDone(t('Merci ! Votre avis a été transmis au restaurant.', 'Thank you! Your review was sent to the restaurant.', '¡Gracias! Su opinión fue enviada al restaurante.'));
  }
  if (done) return <p className="banner banner-info">{done}</p>;
  return (
    <div>
      <p>{t('Comment s’est passée votre livraison ?', 'How was your delivery?', '¿Qué tal fue su entrega?')}</p>
      <div className="row">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={n === rating} className={n <= rating ? '' : 'ghost'} aria-label={t(`${n} étoile${n > 1 ? 's' : ''}`, `${n} star${n > 1 ? 's' : ''}`, `${n} estrella${n > 1 ? 's' : ''}`)} onClick={() => setRating(n)}>★</button>)}</div>
      {rating > 0 && rating <= 3 && <><CutNotice lang={lang} rules={{ comment: { max: 1000 } }}><label htmlFor="c">{t('Dites-nous ce qui n’a pas été', 'Tell us what went wrong', 'Díganos qué salió mal')}</label><textarea id="c" name="comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} /></CutNotice></>}
      <p><button disabled={!rating || busy} onClick={go}>{t('Envoyer', 'Send', 'Enviar')}</button></p>
      {err && <p className="banner banner-stop" role="alert">{err}</p>}
    </div>
  );
}
