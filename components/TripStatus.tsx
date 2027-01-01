'use client';

// While on the way: keeps the courier's screen awake (a locked phone stops sending its position) and says when the
// customer last got a position, so that a silent stop is noticed.
import { useEffect, useState } from 'react';
import { tr, type PLang } from '@/lib/domain/public-i18n';

const QUIET_MS = 90_000;

export function TripStatus({ lang, sentAt }: { lang: PLang; sentAt: number | null }) {
  const t = (fr: string, en: string, es: string) => tr(lang, fr, en, es);
  const [awake, setAwake] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [since] = useState(() => Date.now());

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null; let off = false;
    const nav = navigator as Navigator & { wakeLock?: { request: (k: 'screen') => Promise<typeof lock> } };
    const hold = async () => {
      if (document.visibilityState !== 'visible') return;
      try { const l = (await nav.wakeLock?.request('screen')) ?? null; if (off) void l?.release(); else { lock = l; setAwake(!!l); } } catch { setAwake(false); }
    };
    void hold();
    // The browser releases the lock when the page is hidden: take it again on the way back.
    document.addEventListener('visibilitychange', hold);
    const id = setInterval(() => setNow(Date.now()), 5_000);
    return () => { off = true; clearInterval(id); document.removeEventListener('visibilitychange', hold); void lock?.release().catch(() => undefined); };
  }, []);

  const quiet = now - (sentAt ?? since) > QUIET_MS;
  const at = sentAt ? new Date(sentAt).toLocaleTimeString(lang === 'en' ? 'en-CA' : lang === 'es' ? 'es' : 'fr-CA', { hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <div className={`banner ${quiet ? 'banner-warn' : 'banner-info'}`} role={quiet ? 'alert' : 'status'} style={{ marginBottom: 12 }}>
      <p style={{ margin: 0 }}>{quiet
        ? t('Le client ne reçoit plus votre position. Gardez cette page ouverte et la localisation permise.', 'The customer is no longer getting your position. Keep this page open and location allowed.', 'El cliente ya no recibe su ubicación. Mantenga esta página abierta y la ubicación permitida.')
        : sentAt ? t(`Position envoyée au client à ${at}.`, `Position sent to the customer at ${at}.`, `Ubicación enviada al cliente a las ${at}.`)
          : t('Envoi de la position…', 'Sending the position…', 'Enviando la ubicación…')}</p>
      <p className="small" style={{ margin: '4px 0 0' }}>{awake === false || (awake === null && typeof navigator !== 'undefined' && !('wakeLock' in navigator))
        ? t('Gardez l’écran allumé : un téléphone verrouillé n’envoie plus rien.', 'Keep the screen on: a locked phone sends nothing.', 'Mantenga la pantalla encendida: un teléfono bloqueado no envía nada.')
        : t('L’écran reste allumé tant que cette page est visible.', 'The screen stays on while this page is visible.', 'La pantalla permanece encendida mientras esta página esté visible.')}</p>
    </div>
  );
}
