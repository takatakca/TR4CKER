import { count } from '@/lib/domain/count';
import { ageLabel } from '@/lib/domain/age';
import { Card, Stat } from './ui';
import { pick, type Lang } from '@/lib/core/i18n';
import { median, timing, type Timed } from '@/lib/domain/timings';

export const span = (lang: Lang, m: number | null) => (m === null ? '—' : ageLabel(lang, m));

export function Timings({ lang, list }: { lang: Lang; list: Timed[] }) {
  const all = list.map(timing);
  const delivered = all.filter((t) => t.total !== null).length;
  if (!delivered) return null;
  return (
    <Card title={pick(lang, 'Temps de livraison', 'Delivery times')} icon="clock" sub={pick(lang, `Valeur médiane sur les ${count(lang, delivered)} livraison(s) livrées de la période, d’après les boutons « Ramassée » et « Livrée ».`, `Median over the ${count(lang, delivered)} delivered order(s) of the period, from the “Picked up” and “Delivered” buttons.`)}>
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
