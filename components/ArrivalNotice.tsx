'use client';

// Says on the customer's page when the order leaves and when it arrives. The page reloads itself, so the last status
// seen is kept in this browser to notice the change. No server sends anything: the page has to stay open.
import { useEffect, useState } from 'react';
import { tr, type PLang } from '@/lib/domain/public-i18n';

type Status = 'created' | 'picked_up' | 'arriving' | 'delivered' | 'cancelled';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* this visit only */ } };

export function ArrivalNotice({ lang, id, status, label }: { lang: PLang; id: string; status: Status; label: string }) {
  const t = (fr: string, en: string, es: string) => tr(lang, fr, en, es);
  const [changed, setChanged] = useState<Status | null>(null);
  const [permission, setPermission] = useState<string>('unsupported');
  const key = `tr4cker-seen:${id}`;
  const words = (s: Status) => s === 'delivered' ? t('Votre livraison est arrivée.', 'Your delivery has arrived.', 'Su entrega ha llegado.')
    : s === 'arriving' ? t('Votre livreur arrive dans quelques minutes.', 'Your courier is a few minutes away.', 'Su repartidor llega en unos minutos.')
    : s === 'picked_up' ? t('Votre commande est en route.', 'Your order is on the way.', 'Su pedido está en camino.')
      : t('Cette livraison a été annulée.', 'This delivery was cancelled.', 'Esta entrega fue cancelada.');

  useEffect(() => {
    if (typeof Notification !== 'undefined') setPermission(Notification.permission);
    const before = get(key);
    set(key, status);
    // A first visit is not news, only a change seen from this browser — except « arriving », which matters whenever
    // it is first seen.
    if (before === status || status === 'created' || (!before && status !== 'arriving')) return;
    setChanged(status);
    try { navigator.vibrate?.(300); } catch { /* not on this device */ }
    // Some phones only allow notifications from a service worker, which this app does not install.
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(words(status), { body: label, tag: key }); } catch { /* the banner says it */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const open = status === 'created' || status === 'picked_up' || status === 'arriving';
  return (
    <>
      {/* « Arriving » stays on screen across the page's own reloads. */}
      {!changed && status === 'arriving' && <p className="banner banner-info" style={{ fontSize: 20, fontWeight: 800 }}>{words('arriving')}</p>}
      {changed && <p className="banner banner-info" role="alert" style={{ fontSize: 20, fontWeight: 800 }}>{words(changed)}</p>}
      {open && permission === 'default' && (
        <p><button type="button" className="ghost" onClick={() => void Notification.requestPermission().then(setPermission)}>{t('Me prévenir à l’arrivée', 'Tell me when it arrives', 'Avisarme cuando llegue')}</button></p>
      )}
      {open && permission === 'granted' && <p className="muted small">{t('Gardez cette page ouverte : vous serez prévenu à l’arrivée.', 'Keep this page open: you will be told when it arrives.', 'Deje esta página abierta: se le avisará cuando llegue.')}</p>}
      {open && permission === 'unsupported' && <p className="muted small">{t('Gardez cette page ouverte : elle annonce l’arrivée.', 'Keep this page open: it announces the arrival.', 'Deje esta página abierta: anuncia la llegada.')}</p>}
    </>
  );
}
