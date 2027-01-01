'use client';

import { CutNotice } from './CutNotice';
import { TripStatus } from './TripStatus';

// The courier's page: pickup, live location and recipient PIN-verified handoff.
// 2026-12-07: French, English or Spanish (chosen at the top of the page), the courier's optional first name at pickup
// (so the restaurant can add up tips per courier), what the location is used for before it is shared (Law 25), and the
// payment left to collect at the door when the linked Clover order is not paid.
import { useEffect, useId, useRef, useState } from 'react';
import { apiError, type PLang } from '@/lib/domain/public-i18n';
import { ProofCapture, type PhotoState } from './ProofCapture';

const T = (lang: PLang, fr: string, en: string, es: string) => (lang === 'en' ? en : lang === 'es' ? es : fr);

export function Courier({ token, label, initial, address, requiresPin = false, lang = 'fr', courierName = null, payment = null, allowProof = false, arriving = false }: {
  token: string; label: string; initial: string; address: string | null; requiresPin?: boolean;
  lang?: PLang; courierName?: string | null; payment?: string | null; allowProof?: boolean; arriving?: boolean;
}) {
  const [status, setStatus] = useState(initial);
  const [msg, setMsg] = useState('');
  const [pin, setPin] = useState('');
  const pinHintId = useId();
  const pinTooLong = pin.length > 6;
  const pinIncomplete = requiresPin && pin.length !== 6;
  const [name, setName] = useState(courierName ?? '');
  const last = useRef(0);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [warned, setWarned] = useState(arriving);
  const [denied, setDenied] = useState(false);
  const [photoState, setPhotoState] = useState<PhotoState>('empty');
  const photoPending = useRef(false);
  const strokeActive = useRef(false);
  const [signing, setSigning] = useState(false);
  function changeSigning(active: boolean) {
    strokeActive.current = active;
    setSigning(active);
  }
  function changePhotoState(next: PhotoState) {
    // Guard keyboard submission immediately, including before the next render.
    photoPending.current = next === 'preparing' || next === 'failed';
    setPhotoState(next);
  }
  const proof = useRef<{ signature?: string; photo?: string }>({});
  const t = (fr: string, en: string, es: string) => T(lang, fr, en, es);
  // One tap, one request: a second tap on « Picked up » or « Delivered » is ignored while the first one is on its way.
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  async function send(action: string, extra: Record<string, string | number> = {}) {
    const tap = action !== 'position';
    if (tap) { if (sending.current) return; sending.current = true; setBusy(true); }
    const res = await fetch('/api/track/courier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, action, ...extra }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    if (tap) { sending.current = false; setBusy(false); }
    if (res?.ok && action === 'position') setSentAt(Date.now());
    if (res?.ok && action === 'arriving') {
      // Acknowledging arrival is not a handoff. Leave the current input alone,
      // including digits entered while waiting, and never reopen a finished trip.
      if (j?.ok === true && j.status === 'picked_up') {
        setWarned(true);
        setMsg('');
      } else {
        setMsg(t(
          'Avis d’arrivée non confirmé. Réessayez.',
          'Arrival notice not confirmed. Try again.',
          'No se confirmó el aviso de llegada. Inténtelo de nuevo.'
        ));
      }
      return;
    }
    if (res?.ok) { if (j.status) setStatus(j.status); setMsg(''); if (action !== 'position') setPin(''); } else setMsg(res ? apiError(lang, j.error) : t('Réseau indisponible', 'Network unavailable', 'Red no disponible'));
  }
  // The button that changed the status disappears: move the focus to the new status instead of losing it.
  const state = useRef<HTMLParagraphElement>(null);
  const first = useRef(initial);
  useEffect(() => { if (status !== first.current) { first.current = status; state.current?.focus(); } }, [status]);
  useEffect(() => {
    if (status !== 'picked_up' || !('geolocation' in navigator)) return;
    const id = navigator.geolocation.watchPosition((p) => {
      if (Date.now() - last.current < 20_000) return;
      last.current = Date.now();
      void send('position', { lat: p.coords.latitude, lng: p.coords.longitude });
    // Only a refusal is said here: a passing timeout would contradict the line above, which reports any silence.
    }, (err) => err.code === err.PERMISSION_DENIED && (setDenied(true), setMsg(t('Position non partagée : le client ne voit pas le trajet.', 'Location not shared: the customer cannot see the trip.', 'Ubicación no compartida: el cliente no ve el trayecto.'))), { enableHighAccuracy: true, maximumAge: 15_000 });
    return () => navigator.geolocation.clearWatch(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
  // Cancelled (or confirmed on another device) while this screen stays open: ask every 20 seconds, and on coming back
  // to the page. A failed request says nothing: the network line of the next action will.
  const open = status === 'created' || status === 'picked_up';
  useEffect(() => {
    if (!open) return;
    const ask = async () => {
      if (document.visibilityState !== 'visible') return;
      const res = await fetch('/api/track/courier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, action: 'check' }) }).catch(() => null);
      const j = res?.ok ? await res.json().catch(() => null) : null;
      if (j && (j.status === 'cancelled' || j.status === 'delivered')) { setStatus(j.status); setMsg(''); setPin(''); }
    };
    const id = setInterval(ask, 20_000);
    document.addEventListener('visibilitychange', ask);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', ask); };
  }, [open, token]);
  const big = { width: '100%', minHeight: 72, fontSize: 24 };
  return (
    <section>
      <h1>{label}</h1>
      {address && <p style={{ fontSize: 20 }}>{address} · <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">Maps</a></p>}
      <p className="muted" ref={state} tabIndex={-1}>{status === 'created' ? t('À ramasser', 'To pick up', 'Por recoger') : status === 'picked_up' && denied ? t('En route', 'On the way', 'En camino') : status === 'picked_up' ? t('En route — position partagée', 'On the way — location shared', 'En camino — ubicación compartida') : status === 'delivered' ? t('Livrée', 'Delivered', 'Entregado') : t('Annulée', 'Cancelled', 'Cancelado')}</p>
      {payment && status !== 'delivered' && status !== 'cancelled' && <p className="banner banner-info">{payment}</p>}
      {status === 'created' && (
        <form onSubmit={(e) => { e.preventDefault(); void send('picked_up', name.trim() ? { courierName: name.trim() } : {}); }}>
          <CutNotice lang={lang} rules={{ courierName: { max: 30, how: 'person' } }}><label style={{ display: 'block', margin: '12px 0' }}>{t('Votre prénom (facultatif, pour vos pourboires)', 'Your first name (optional, for your tips)', 'Su nombre (opcional, para sus propinas)')}
            <input name="courierName" value={name} autoComplete="given-name" onChange={(e) => setName(e.target.value)} style={{ display: 'block', width: '100%', minHeight: 48, fontSize: 18 }} />
          </label></CutNotice>
          <p className="muted small">{t('En touchant « Ramassée », la position de ce téléphone est envoyée au client toutes les 20 secondes, jusqu’à « Livrée », puis effacée.', 'When you tap “Picked up”, this phone’s position is sent to the customer every 20 seconds until “Delivered”, then erased.', 'Al tocar «Recogido», la ubicación de este teléfono se envía al cliente cada 20 segundos hasta «Entregado» y luego se borra.')}</p>
          <button type="submit" style={big} disabled={busy}>{t('Ramassée', 'Picked up', 'Recogido')}</button>
        </form>
      )}
      {status === 'picked_up' && !denied && <TripStatus lang={lang} sentAt={sentAt} />}
      {status === 'picked_up' && (warned
        ? <p className="banner banner-info" role="status">{t('Avis d’arrivée enregistré.', 'Arrival notice recorded.', 'Aviso de llegada registrado.')}
            {requiresPin && <> {t(
              'Vérifiez le code du client avant de confirmer la remise.',
              'Check the customer’s code before confirming delivery.',
              'Revise el código del cliente antes de confirmar la entrega.'
            )}</>}</p>
        : <p><button type="button" className="ghost" style={big} disabled={busy} onClick={() => void send('arriving')}>{t('J’arrive dans quelques minutes', 'I am a few minutes away', 'Llego en unos minutos')}</button></p>)}
      {status === 'picked_up' && (
        <form onSubmit={(e) => { e.preventDefault(); if (strokeActive.current || photoPending.current || pinIncomplete) return; void send('delivered', { ...(requiresPin ? { pin } : {}), ...proof.current }); }}>
          {requiresPin && <label style={{ display: 'block', margin: '16px 0' }}>{t('Code du client (6 chiffres)', 'Customer code (6 digits)', 'Código del cliente (6 dígitos)')}
            {/* Normalize separators before checking length. Never submit a prefix of a longer code. */}
            <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*"
              value={pin} onChange={(e) => setPin(e.currentTarget.value.replace(/\D/g, ''))}
              aria-invalid={pinTooLong} aria-describedby={pinHintId}
              placeholder="000000" style={{ display: 'block', width: '100%', minHeight: 56, fontSize: 28, letterSpacing: 8 }} />
          </label>}
          {requiresPin && (
            <div id={pinHintId} role="status" aria-atomic="true">
              {pinTooLong ? (
                <p className="banner banner-warn">{t(
                  'Trop de chiffres. Vérifiez le code du client et gardez exactement six chiffres.',
                  'Too many digits. Check the customer’s code and enter exactly six digits.',
                  'Demasiados dígitos. Revise el código del cliente e introduzca exactamente seis dígitos.'
                )}</p>
              ) : pin.length > 0 && pinIncomplete ? (
                <p className="muted small">{t(
                  `Encore ${6 - pin.length} chiffre${pin.length === 5 ? '' : 's'}.`,
                  `${6 - pin.length} more digit${pin.length === 5 ? '' : 's'}.`,
                  pin.length === 5 ? 'Falta 1 dígito.' : `Faltan ${6 - pin.length} dígitos.`
                )}</p>
              ) : null}
            </div>
          )}
          {allowProof && <ProofCapture lang={lang} value={proof} onSigning={changeSigning} state={photoState} onState={changePhotoState} disabled={busy} />}
          <button type="submit" style={big} disabled={busy || signing || photoState === 'preparing' || photoState === 'failed' || pinIncomplete}>{t('Livrée', 'Delivered', 'Entregado')}</button>
        </form>
      )}
      {status === 'delivered' && <p className="banner banner-info" role="status">{t('Remise confirmée. Merci ! Vous pouvez fermer cette page.', 'Handoff confirmed. Thank you! You can close this page.', 'Entrega confirmada. ¡Gracias! Puede cerrar esta página.')}</p>}
      {status === 'cancelled' && <p className="banner banner-warn" role="alert" style={{ fontSize: 20, fontWeight: 800 }}>{t('Cette livraison a été annulée : rien à remettre. Votre position n’est plus envoyée.', 'This delivery was cancelled: nothing to hand over. Your location is no longer sent.', 'Esta entrega fue cancelada: no hay nada que entregar. Su ubicación ya no se envía.')}</p>}
      {msg && <p className="banner banner-warn" role="alert">{msg}</p>}
    </section>
  );
}
