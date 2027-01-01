// One screen for the period: deliveries, times, tips, reviews and the latest events, from what TR4CKER already holds.
// Internal to TR4CKER: it is not connected to the TAKATAK V1 dashboard or to a website.
import { DashboardRefresh } from './DashboardRefresh';
import { count } from '@/lib/domain/count';
import { span } from './Timings';
import { Badge, Card, Empty, Stat } from './ui';
import { money, pick, type Lang } from '@/lib/core/i18n';
import { appTimeZone } from '@/lib/core/time';
import { listBoard, listDeliveries, unreadOrders } from '@/lib/domain/deliveries';
import { events, type Kind } from '@/lib/domain/events';
import { median, timing } from '@/lib/domain/timings';

const WORDS: Record<Kind, [string, string]> = { created: ['Créée', 'Created'], picked_up: ['Ramassée', 'Picked up'], delivered: ['Livrée', 'Delivered'], cancelled: ['Annulée', 'Cancelled'] };

export async function Dashboard({ merchantId, lang, days, premium }: { merchantId: string; lang: Lang; days: 1 | 7 | 30; premium: boolean }) {
  const list = await listDeliveries(merchantId, days * 24);
  // « To pick up » and « on the way » are about now, whatever the period shown.
  const open = await listBoard(merchantId);
  const inState = (s: string) => (s === 'created' ? open : list).filter((d) => d.status === s).length;
  const times = list.map(timing);
  const done = list.filter((d) => d.status === 'delivered');
  const tips = done.reduce((t, d) => t + (d.clover?.tipCents ?? 0), 0);
  const unread = unreadOrders(done);
  const rated = list.filter((d) => d.rating !== null);
  const average = rated.length ? rated.reduce((t, d) => t + d.rating!, 0) / rated.length : null;
  const last = events(list, Date.now() - days * 86400_000).slice(0, 8);
  const now = open.filter((d) => d.status === 'picked_up');
  const time = (iso: string) => new Date(iso).toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA', { ...(days === 1 ? {} : { day: 'numeric', month: 'short' }), hour: '2-digit', minute: '2-digit', timeZone: appTimeZone() });
  const more = (href: string, fr: string, en: string) => <p className="no-print" style={{ marginBottom: 0 }}><a href={href}>{pick(lang, fr, en)}</a></p>;
  const q = days === 1 ? '' : `?days=${days}`;
  return (
    <>
      <noscript><meta httpEquiv="refresh" content="60" /></noscript>
      <div className="row no-print" style={{ marginBottom: 16 }}>
        {([1, 7, 30] as const).map((n) => <a key={n} className={`btn${days === n ? '' : ' ghost'}`} aria-current={days === n ? 'true' : undefined} href={n === 1 ? '/app/dashboard' : `/app/dashboard?days=${n}`}>{n === 1 ? '24 h' : `${n} ${pick(lang, 'jours', 'days')}`}</a>)}
      </div>
      <DashboardRefresh lang={lang} />
      <Card title={pick(lang, 'Livraisons', 'Deliveries')} icon="truck">
        <div className="grid">
          <Stat label={pick(lang, 'Créées', 'Created')} value={count(lang, list.length)} />
          <Stat label={pick(lang, 'À ramasser', 'To pick up')} value={count(lang, inState('created'))} />
          <Stat label={pick(lang, 'En route', 'On the way')} value={count(lang, now.length)} />
          <Stat label={pick(lang, 'Livrées', 'Delivered')} value={count(lang, done.length)} />
          <Stat label={pick(lang, 'Annulées', 'Cancelled')} value={count(lang, inState('cancelled'))} />
        </div>
        {now.length > 0 && <p className="muted small">{pick(lang, 'En route : ', 'On the way: ')}{now.map((d) => `${d.label}${d.courierName ? ` (${d.courierName})` : ''}`).join(', ')}</p>}
        {more(`/app/deliveries${q}`, 'Voir l’historique', 'See the history')}
      </Card>
      <Card title={pick(lang, 'Temps (valeur médiane)', 'Times (median)')} icon="clock">
        <div className="grid">
          <Stat label={pick(lang, 'Avant le ramassage', 'Before pickup')} value={span(lang, median(times.map((t) => t.wait)))} />
          <Stat label={pick(lang, 'Sur la route', 'On the road')} value={span(lang, median(times.map((t) => t.road)))} />
          <Stat label={pick(lang, 'De la commande à la remise', 'Order to handoff')} value={span(lang, median(times.map((t) => t.total)))} />
        </div>
      </Card>
      {premium && (
        <Card title={pick(lang, 'Pourboires et avis', 'Tips and reviews')} icon="star">
          <div className="grid">
            <Stat label={pick(lang, 'Pourboires (Clover)', 'Tips (Clover)')} value={money(tips, lang)} />
            <Stat label={pick(lang, 'Note moyenne', 'Average rating')} value={average === null ? '—' : `${average.toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA', { maximumFractionDigits: 1 })} / 5`} />
            <Stat label={pick(lang, 'Avis reçus', 'Reviews received')} value={count(lang, rated.length)} />
            <Stat label={pick(lang, 'Avis de 1 à 3', 'Reviews of 1 to 3')} value={count(lang, rated.filter((d) => d.rating! <= 3).length)} />
          </div>
          {unread > 0 && (
            <p role="alert" className="banner banner-warn">
              <strong>{pick(lang, 'Total partiel.', 'Partial total.')}</strong>{' '}
              {unread === 1
                ? pick(lang, 'Une commande Clover n’a pas été lue. Son pourboire est exclu du total.', 'One Clover order could not be read. Its tip is excluded from the total.')
                : pick(lang, `${count(lang, unread)} commandes Clover n’ont pas été lues. Leurs pourboires sont exclus du total.`, `${count(lang, unread)} Clover orders could not be read. Their tips are excluded from the total.`)}
            </p>
          )}
          <div className="row">{more(`/app/tips${q}`, 'Voir les pourboires', 'See the tips')}{more('/app/reviews', 'Voir les avis', 'See the reviews')}</div>
        </Card>
      )}
      <Card title={pick(lang, 'Derniers événements', 'Latest events')} icon="log">
        {last.length === 0 ? <Empty icon="truck">{pick(lang, 'Rien pour cette période.', 'Nothing for this period.')}</Empty> : last.map((e) => (
          <div key={`${e.id}:${e.kind}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', padding: '6px 0' }}>
            <span className="muted small" style={{ minWidth: 64 }}>{time(e.at)}</span><Badge>{pick(lang, WORDS[e.kind][0], WORDS[e.kind][1])}</Badge><span style={{ flex: '1 1 120px', overflowWrap: 'anywhere' }}>{e.label}</span>
          </div>
        ))}
        {/* The journal offers 24 h and 7 days. Only delivery history covers 30 days. */}
        <div className="row no-print">
          {days === 1
            ? more('/app/events', 'Voir le journal des dernières 24 h', 'View events from the last 24 hours')
            : more('/app/events?days=7', 'Voir le journal des 7 derniers jours', 'View events from the last 7 days')}
          {days === 30 && more('/app/deliveries?days=30',
            'Voir l’historique des livraisons sur 30 jours', 'View 30-day delivery history')}
        </div>
      </Card>
    </>
  );
}
