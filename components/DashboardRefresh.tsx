'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

const MINUTE = 60_000;

export function DashboardRefresh({ lang }: { lang: 'fr' | 'en' }) {
  const router = useRouter();
  const [paused, setPaused] = useState(false);
  const [offline, setOffline] = useState<boolean | null>(null);
  const [pending, startTransition] = useTransition();
  const en = lang === 'en';

  useEffect(() => {
    const connection = () => setOffline(!navigator.onLine);
    connection();
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    return () => {
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
    };
  }, []);

  const refresh = useCallback(() => {
    if (!navigator.onLine) return;
    startTransition(() => router.refresh());
  }, [router, startTransition]);

  useEffect(() => {
    if (paused || pending) return;
    // An overdue background tab needs just one update when it becomes visible.
    let due = Date.now() + MINUTE;
    const check = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine || Date.now() < due) return;
      due = Date.now() + MINUTE;
      refresh();
    };
    const timer = window.setInterval(check, MINUTE);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('online', check);
    };
  }, [paused, pending, refresh]);

  function toggle() {
    if (paused && !pending) refresh();
    setPaused(!paused);
  }

  // Without JavaScript the server still supplies the original timed reload.
  if (offline === null) return null;
  const automatic = paused
    ? (en ? 'Automatic updates paused.' : 'Actualisation automatique en pause.')
    : (en ? 'Automatic updates every minute.' : 'Actualisation automatique chaque minute.');
  return (
    <div className="no-print" style={{ marginBottom: 16 }}>
      <div className="row" style={{ alignItems: 'center' }}>
        <button type="button" className="ghost" onClick={toggle}>
          {paused
            ? (en ? 'Resume automatic updates' : 'Reprendre l’actualisation automatique')
            : (en ? 'Pause automatic updates' : 'Suspendre l’actualisation automatique')}
        </button>
        <button type="button" className="ghost" aria-disabled={pending || offline}
          style={{ opacity: pending || offline ? 0.65 : 1 }}
          onClick={() => { if (!pending && !offline) refresh(); }}>
          {en ? 'Refresh now' : 'Actualiser maintenant'}
        </button>
      </div>
      <p className="muted small" role="status" aria-atomic="true" style={{ margin: '8px 0 0' }}>
        {automatic}{' '}
        {offline
          ? (en ? 'Offline. The figures on screen may be out of date.' : 'Hors ligne. Les chiffres affichés peuvent avoir changé.')
          : pending && (en ? 'Refreshing…' : 'Actualisation en cours…')}
      </p>
    </div>
  );
}
