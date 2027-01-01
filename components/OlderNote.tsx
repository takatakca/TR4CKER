// What the screens show stops at 30 days; the accounting export (VIP) goes further back. Nothing is deleted by this.
import { pick, type Lang } from '@/lib/core/i18n';

export function OlderNote({ lang }: { lang: Lang }) {
  return <p className="muted small" role="note">{pick(lang, 'Cet écran s’arrête à 30 jours. Pour plus ancien : l’export comptable (forfait VIP) remonte jusqu’à 92 jours.', 'This screen stops at 30 days. For older deliveries, the accounting export (VIP plan) goes back up to 92 days.')}</p>;
}
