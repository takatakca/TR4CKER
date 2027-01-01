import { count } from '@/lib/domain/count';
import { ageLabel } from '@/lib/domain/age';
import { Card, Stat } from './ui';
import { pick, type Lang } from '@/lib/core/i18n';
import { median, timing, type Timed } from '@/lib/domain/timings';

export const span = (lang: Lang, m: number | null) => (m === null ? '—' : ageLabel(lang, m));

export function Timings({ lang, list, filtered = false }: { lang: Lang; list: Timed[]; filtered?: boolean }) {
  const all = list.map(timing);
  const delivered = all.filter((t) => t.total !== null).length;
  if (!delivered) return null;

  const n = count(lang, delivered);
  const scope = filtered ? pick(lang, 'parmi les résultats filtrés', 'in the filtered results') : pick(lang, 'sur la période', 'in this period');
  const description = pick(
    lang,
    `Médianes pour ${n} ${delivered === 1 ? 'livraison terminée' : 'livraisons terminées'} ${scope}, d’après les boutons « Ramassée » et « Livrée ».`,
    `Medians for ${n} delivered ${delivered === 1 ? 'order' : 'orders'} ${scope}, based on the “Picked up” and “Delivered” buttons.`,
  );
  return (
    <Card title={pick(lang, 'Temps de livraison', 'Delivery times')} icon="clock" sub={description}>
      <div className="grid">
        <Stat label={pick(lang, 'Avant le ramassage', 'Before pickup')} value={span(lang, median(all.map((t) => t.wait)))} />
        <Stat label={pick(lang, 'Sur la route', 'On the road')} value={span(lang, median(all.map((t) => t.road)))} />
        <Stat label={pick(lang, 'De la commande à la remise', 'Order to handoff')} value={span(lang, median(all.map((t) => t.total)))} />
      </div>
    </Card>
  );
}

/** One line under a delivery of the history. */
export function TimingLine({ lang, d }: { lang: Lang; d: Timed }) {
  const t = timing(d);
  if (t.total === null) return null;
  return <div className="muted small">{pick(lang, 'Remise en', 'Handed over in')} {span(lang, t.total)}{t.road === null ? '' : ` · ${pick(lang, 'dont route', 'on the road')} ${span(lang, t.road)}`}</div>;
}
