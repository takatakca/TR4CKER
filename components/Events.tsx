import { count } from '@/lib/domain/count';
import { Badge, Card, Empty } from './ui';
import { pick, type Lang } from '@/lib/core/i18n';
import { appTimeZone } from '@/lib/core/time';
import { listDeliveries } from '@/lib/domain/deliveries';
import { events, type Kind } from '@/lib/domain/events';

const WORDS: Record<Kind, [string, string, 'plain' | 'warn' | 'ok' | 'stop']> = { created: ['Créée', 'Created', 'plain'], picked_up: ['Ramassée', 'Picked up', 'warn'], delivered: ['Livrée', 'Delivered', 'ok'], cancelled: ['Annulée', 'Cancelled', 'stop'] };
const SHOWN = 100;

export async function Events({ merchantId, lang, days }: { merchantId: string; lang: Lang; days: 1 | 7 }) {
  // Deliveries created up to a day before the window may still have events inside it.
  const list = events(await listDeliveries(merchantId, (days + 1) * 24), Date.now() - days * 86400_000);
  const when = (iso: string) => new Date(iso).toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA', { ...(days === 1 ? {} : { day: 'numeric', month: 'short' }), hour: '2-digit', minute: '2-digit', timeZone: appTimeZone() });
  return (
    <>
      <meta httpEquiv="refresh" content="30" />
      <div className="row no-print" style={{ marginBottom: 16 }}><a className={`btn${days === 1 ? '' : ' ghost'}`} href="/app/events">24 h</a><a className={`btn${days === 7 ? '' : ' ghost'}`} href="/app/events?days=7">{pick(lang, '7 jours', '7 days')}</a></div>
      <Card title={pick(lang, 'Ce qui s’est passé', 'What happened')} icon="log" right={<Badge>{count(lang, list.length)}</Badge>} sub={pick(lang, 'Relu toutes les 30 secondes.', 'Read again every 30 seconds.')}>
        {list.length === 0 && <Empty icon="truck">{pick(lang, 'Rien pour cette période.', 'Nothing for this period.')}</Empty>}
        {list.slice(0, SHOWN).map((e) => (
          <div key={`${e.id}:${e.kind}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', padding: '8px 0' }}>
            <span className="muted small" style={{ minWidth: 64 }}>{when(e.at)}</span>
            <Badge tone={WORDS[e.kind][2]}>{pick(lang, WORDS[e.kind][0], WORDS[e.kind][1])}</Badge>
            <span style={{ flex: '1 1 120px', overflowWrap: 'anywhere' }}><strong>{e.label}</strong>{e.courier ? ` · ${e.courier}` : ''}</span>
          </div>
        ))}
        {list.length > SHOWN && <p className="muted small">{pick(lang, `Les ${SHOWN} plus récents sur ${count(lang, list.length)}.`, `The ${SHOWN} most recent of ${count(lang, list.length)}.`)}</p>}
      </Card>
    </>
  );
}
