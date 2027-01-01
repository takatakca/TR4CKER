'use client';

// Says on the customer's page when the order leaves and when it arrives. The page reloads itself, so the last status
// seen is kept in this browser to notice the change. No server sends anything: the page has to stay open.
import { useEffect, useState } from 'react';
import { tr, type PLang } from '@/lib/domain/public-i18n';

type PermissionState = NotificationPermission | 'unsupported' | 'requesting' | 'dismissed' | 'failed';

function browserPermission(): NotificationPermission | 'unsupported' {
  try {
    if (typeof Notification === 'undefined') return 'unsupported';
    const value = Notification.permission;
    if (value === 'granted' || value === 'denied') return value;
    if (value === 'default' && typeof Notification.requestPermission === 'function') return value;
  } catch { /* Some embedded browsers restrict access to this API. */ }
  return 'unsupported';
}

type Status = 'created' | 'picked_up' | 'arriving' | 'delivered' | 'cancelled';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* this visit only */ } };

export function ArrivalNotice({ lang, id, status, label }: { lang: PLang; id: string; status: Status; label: string }) {
  const t = (fr: string, en: string, es: string) => tr(lang, fr, en, es);
  const [changed, setChanged] = useState<Status | null>(null);
  const [permission, setPermission] = useState<PermissionState>('unsupported');
  const key = `tr4cker-seen:${id}`;
  const words = (s: Status) => s === 'delivered' ? t('Votre livraison est arrivée.', 'Your delivery has arrived.', 'Su entrega ha llegado.')
    : s === 'arriving' ? t('Votre livreur arrive dans quelques minutes.', 'Your courier is a few minutes away.', 'Su repartidor llega en unos minutos.')
    : s === 'picked_up' ? t('Votre commande est en route.', 'Your order is on the way.', 'Su pedido está en camino.')
      : t('Cette livraison a été annulée.', 'This delivery was cancelled.', 'Esta entrega fue cancelada.');

  useEffect(() => {
    setPermission(browserPermission());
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

  async function askPermission() {
    if (permission === 'requesting') return;
    // A browser setting may have changed since this page was opened.
    const current = browserPermission();
    if (current !== 'default') {
      setPermission(current);
      return;
    }
    setPermission('requesting');
    try {
      const result = await Notification.requestPermission();
      if (result === 'granted' || result === 'denied') setPermission(result);
      else setPermission(result === 'default' ? 'dismissed' : 'failed');
    } catch {
      const latest = browserPermission();
      setPermission(latest === 'default' ? 'failed' : latest);
    }
  }

  const canAsk = permission === 'default' || permission === 'dismissed' || permission === 'failed';
  const open = status === 'created' || status === 'picked_up' || status === 'arriving';
  return (
    <>
      {/* « Arriving » stays on screen across the page's own reloads. */}
      {!changed && status === 'arriving' && <p className="banner banner-info" style={{ fontSize: 20, fontWeight: 800 }}>{words('arriving')}</p>}
      {changed && <p className="banner banner-info" role="alert" style={{ fontSize: 20, fontWeight: 800 }}>{words(changed)}</p>}
      {open && (
        <>
          {(canAsk || permission === 'requesting') && (
            <p>
              <button type="button" className="ghost" disabled={permission === 'requesting'}
                onClick={() => void askPermission()}>
                {t('Me prévenir à l’arrivée', 'Tell me when it arrives', 'Avisarme cuando llegue')}
              </button>
            </p>
          )}
          <div className="muted small" role="status" aria-atomic="true">
            {permission === 'requesting' && t(
              'En attente de votre réponse dans le navigateur.',
              'Waiting for your response in the browser.',
              'Esperando su respuesta en el navegador.'
            )}
            {permission === 'denied' && t(
              'Les notifications sont bloquées dans ce navigateur.',
              'Notifications are blocked in this browser.',
              'Las notificaciones están bloqueadas en este navegador.'
            )}
            {permission === 'dismissed' && t(
              'Aucun choix enregistré. Vous pouvez réessayer.',
              'No choice was saved. You can try again.',
              'No se guardó ninguna opción. Puede volver a intentarlo.'
            )}
            {permission === 'failed' && t(
              'Impossible de confirmer l’autorisation. Vous pouvez réessayer.',
              'Permission could not be confirmed. You can try again.',
              'No se pudo confirmar el permiso. Puede volver a intentarlo.'
            )}
            {permission === 'granted' && t(
              'Notifications autorisées dans ce navigateur.',
              'Notifications are allowed in this browser.',
              'Las notificaciones están permitidas en este navegador.'
            )}
            {permission === 'unsupported' && t(
              'Les notifications ne sont pas disponibles ici.',
              'Notifications are unavailable here.',
              'Las notificaciones no están disponibles aquí.'
            )}
          </div>
          <p className="muted small">{t(
            'Gardez cette page ouverte pour voir l’arrivée de votre livraison.',
            'Keep this page open to see when your delivery arrives.',
            'Mantenga esta página abierta para saber cuándo llega su entrega.'
          )}</p>
        </>
      )}
    </>
  );
}
