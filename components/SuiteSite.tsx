// What goes to the TAKATAK suite for the restaurant's website and dashboard, and what does not.
import { ApiForm } from './ApiForm';
import { Badge, Banner, Card, Empty } from './ui';
import { pick, type Lang } from '@/lib/core/i18n';
import { suiteConnected, suiteLog, suiteStatusOn, type Sent } from '@/lib/domain/suite-status';

const STATUS: Record<Sent, [string, string]> = { created: ['Créée', 'Created'], picked_up: ['En route', 'On the way'], delivered: ['Livrée', 'Delivered'], cancelled: ['Annulée', 'Cancelled'] };

export async function SuiteSite({ merchantId, lang }: { merchantId: string; lang: Lang }) {
  const [on, log] = await Promise.all([suiteStatusOn(merchantId), suiteLog(merchantId)]);
  const connected = suiteConnected();
  return (
    <>
      <Banner tone={connected ? 'info' : 'warn'}>{connected
        ? pick(lang, 'Liaison avec Food Hub configurée sur ce serveur.', 'The Food Hub link is set up on this server.')
        : pick(lang, 'Liaison avec Food Hub non configurée sur ce serveur : rien ne peut partir.', 'The Food Hub link is not set up on this server: nothing can be sent.')}</Banner>
      <Card title={pick(lang, 'Envoyer l’état des livraisons', 'Send delivery statuses')} icon="link" right={<Badge tone={on ? 'ok' : 'plain'}>{on ? pick(lang, 'Activé', 'On') : pick(lang, 'Désactivé', 'Off')}</Badge>}
        sub={pick(lang, 'Seulement pour les livraisons liées à une commande Clover. Envoyé : l’ID de la commande, l’état et l’heure. Jamais le nom, l’adresse, la position ni les liens.', 'Only for deliveries linked to a Clover order. Sent: the order ID, the status and the time. Never a name, address, position or link.')}>
        <ApiForm action="/api/deliveries/suite-status" method="PUT" lang={lang} fields={[{ name: 'on', label: pick(lang, 'Envoi à la suite TAKATAK', 'Sending to the TAKATAK suite'), type: 'select', defaultValue: on ? 'yes' : 'no', options: [{ value: 'no', label: pick(lang, 'Désactivé', 'Off') }, { value: 'yes', label: pick(lang, 'Activé', 'On') }] }]} submit={pick(lang, 'Enregistrer', 'Save')} done={pick(lang, 'Réglage enregistré.', 'Setting saved.')} />
      </Card>
      <Card title={pick(lang, '10 derniers envois', 'Last 10 sends')} icon="list">
        {/* Sends can finish out of order: newest first by the time of the change. */}
        {log.length === 0 ? <Empty icon="list">{pick(lang, 'Aucun envoi pour l’instant.', 'Nothing sent yet.')}</Empty> : [...log].sort((a, b) => b.at.localeCompare(a.at)).map((l) => (
          <div key={`${l.orderRef}:${l.status}:${l.at}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', padding: '8px 0' }}>
            <div style={{ overflowWrap: 'anywhere' }}>{l.orderRef} · {pick(lang, STATUS[l.status][0], STATUS[l.status][1])}<div className="muted small">{new Date(l.at).toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA', { dateStyle: 'medium', timeStyle: 'short', timeZone: process.env.APP_TIMEZONE || 'America/Toronto' })}</div></div>
            <Badge tone={l.sent ? 'ok' : 'warn'}>{l.sent ? pick(lang, 'Reçu par Food Hub', 'Received by Food Hub') : pick(lang, 'Pas reçu', 'Not received')}</Badge>
          </div>
        ))}
      </Card>
      <p className="muted small">{pick(lang, 'Pas encore fait : la position en direct sur votre site, le lien de suivi envoyé à votre site et le tableau de bord TAKATAK V1.', 'Not built yet: the live position on your website, the tracking link sent to your website, and the TAKATAK V1 dashboard.')}</p>
    </>
  );
}
