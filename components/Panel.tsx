import { DeliveryCopyScope, DeliveryLink } from './DeliveryLink';
import { BoundNotice } from './BoundNotice';
import { CutNotice } from './CutNotice';
import { count } from '@/lib/domain/count';
import { screenStamp } from '@/lib/domain/same-business';
import { StaleTab } from './StaleTab';
import { SharedWords } from './SharedWords';
import { OlderNote } from './OlderNote';
import { Dashboard } from './Dashboard';
import { Events } from './Events';
import { TimingLine, Timings } from './Timings';
import { SuiteSite } from './SuiteSite';
import { Done, RemoveButton } from './RemoveButton';
import { matches, param, type Query } from '@/lib/domain/search';
import { ListTools, type Choice } from './ListTools';
import { PrintButton } from './PrintButton';
import { FirstSteps, ScreenHelp, type Step } from './Guide';
import { SCREEN_HELP } from '@/lib/domain/screen-help';
import { getStore } from '@/lib/core/store';
import { DELIVERIES, listBoard } from '@/lib/domain/deliveries';
import { appTimeZone } from '@/lib/core/time';
import { cloverConfig } from '@/lib/clover/config';
import { tierAtLeast } from '@/lib/app';
import { money, pick, type Lang } from '@/lib/core/i18n';
import type { PageCtx } from '@/lib/core/page';
import { proofIds } from '@/lib/domain/proof';
import { getSettings, links, listDeliveries, tipsReport, type Delivery } from '@/lib/domain/deliveries';
import { ApiForm } from './ApiForm';
import { Badge, Card, Empty, Stat } from './ui';

// TR4CKER screens (lib/domain `sections`): deliveries in progress, new delivery, history, tips and reviews (Premium).
const STATUS: Record<string, [string, string, 'plain' | 'brand' | 'ok' | 'warn']> = {
  created: ['À ramasser', 'To pick up', 'plain'], picked_up: ['En route', 'On the way', 'brand'], delivered: ['Livrée', 'Delivered', 'ok'], cancelled: ['Annulée', 'Cancelled', 'warn'],
};

export async function Panel(props: { ctx: PageCtx; section: string; query?: Record<string, string> }) {
  const lines = (SCREEN_HELP[props.section] ?? []).map(([fr, en]) => pick(props.ctx.lang, fr, en));
  const cancelled = props.query?.fait === 'livraison';
  const gone = cancelled ? (await listDeliveries(props.ctx.merchantId!, 31 * 24)).find((d) => d.id === props.query?.qui) : undefined;
  const name = gone ? ` ${[gone.label, gone.customerFirstName].filter(Boolean).join(' · ')}` : '';
  return <>{cancelled && <Done text={pick(props.ctx.lang, `Livraison${name} annulée : ses liens ne fonctionnent plus.`, `Delivery${name} cancelled: its links no longer work.`)} stamp={props.query?.t ?? ''} />}{screen(props)}<ScreenHelp lang={props.ctx.lang} lines={lines} /><SharedWords lang={props.ctx.lang} /><StaleTab url="/api/deliveries/screen" screen={screenStamp(props.ctx.session)} lang={props.ctx.lang} /></>;
}

function screen({ ctx, section, query }: { ctx: PageCtx; section: string; query?: Record<string, string> }) {
  switch (section) {
    case '': return <InProgress ctx={ctx} query={query} />;
    case 'new': return <NewDelivery ctx={ctx} />;
    case 'deliveries': return <History ctx={ctx} days={query?.days === '30' ? 30 : query?.days === '7' ? 7 : 1} query={query} />;
    case 'tips': return <Tips ctx={ctx} days={query?.days === '30' ? 30 : query?.days === '7' ? 7 : 1} query={query} />;
    case 'reviews': return <Reviews ctx={ctx} query={query} />;
    case 'accounting': return <Accounting ctx={ctx} blocked={query?.export === 'blocked'} />;
    case 'dashboard': return <Dashboard merchantId={ctx.merchantId!} lang={ctx.lang} days={query?.days === '30' ? 30 : query?.days === '7' ? 7 : 1} premium={tierAtLeast(ctx.tier, 'premium')} />;
    case 'events': return <Events merchantId={ctx.merchantId!} lang={ctx.lang} days={query?.days === '7' ? 7 : 1} />;
    case 'site': return <SuiteSite merchantId={ctx.merchantId!} lang={ctx.lang} />;
    default: return null;
  }
}

// The linked Clover order as last read: paid, to collect at the door, refunded… (Orders/Payments Read).
const PAY: Record<string, [string, string, 'plain' | 'brand' | 'ok' | 'warn' | 'stop']> = {
  PAID: ['Payée', 'Paid', 'ok'], OPEN: ['À encaisser', 'To collect', 'warn'], PARTIALLY_PAID: ['Partiellement payée', 'Partly paid', 'warn'],
  REFUNDED: ['Remboursée', 'Refunded', 'stop'], PARTIALLY_REFUNDED: ['Remboursée en partie', 'Partly refunded', 'warn'],
};
export function CloverCell({ d, lang, showTip }: { d: Delivery; lang: Lang; showTip: boolean }) {
  const o = d.clover;
  if (!o) return <span className="muted">{d.orderRef ? pick(lang, 'Non lue', 'Not read') : '—'}</span>;
  if (o.missing) return <Badge tone="stop">{pick(lang, 'Introuvable dans Clover', 'Not found in Clover')}</Badge>;
  const [fr, en, tone] = PAY[o.paymentState ?? ''] ?? (o.paymentState ? ['Autre état dans Clover', 'Other state in Clover', 'plain'] as const : ['—', '—', 'plain'] as const);
  return (
    <>
      <Badge tone={tone}>{pick(lang, fr, en)}</Badge>
      {o.paymentState !== 'PAID' && <div className="muted small">{pick(lang, 'lu le ', 'read ')}{new Date(o.syncedAt).toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: appTimeZone() })}</div>}
      {o.totalCents !== null && <div className="muted small">{money(o.totalCents, lang)}{showTip && o.tipCents > 0 ? ` · ${pick(lang, 'pourboire', 'tip')} ${money(o.tipCents, lang)}` : ''}</div>}
    </>
  );
}

/** Enough to tell two deliveries apart: number, customer, address and time. */
const who = (d: Delivery, time: (iso: string) => string) => [d.label, d.customerFirstName, d.address, time(d.createdAt)].filter(Boolean).join(' · ');

const isOpenDelivery = (d: Delivery) => d.status === 'created' || d.status === 'picked_up';

function Table({ ctx, list, actions, proofs }: { ctx: PageCtx; list: Delivery[]; actions: boolean; proofs?: Set<string> }) {
  const { lang } = ctx;
  const base = cloverConfig.appBaseUrl || '';
  const time = (iso: string | null) => (iso ? new Date(iso).toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short', timeZone: appTimeZone() }) : '—');
  const can = actions && ctx.can('deliveries.manage');
  return (
    // A list that wraps, not a table: on a narrow or zoomed screen the links and buttons go under the details.
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{list.map((d) => {
      const l = links(d, base);
      const [fr, en, tone] = STATUS[d.status];
      return (
        <li key={d.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'flex-start', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
          <div style={{ flex: '1 1 150px', minWidth: 0 , overflowWrap: 'anywhere' }}><strong>{d.label}</strong> {d.customerFirstName ?? ''}{d.address && <div className="muted small">{d.address}</div>}<TimingLine lang={lang} d={d} /><div className="muted small">{time(d.createdAt)}{d.source === 'foodhub' && ' · Food Hub'}</div></div>
          <div style={{ flex: '1 1 110px', minWidth: 0 , overflowWrap: 'anywhere' }}><Badge tone={tone}>{pick(lang, fr, en)}</Badge>{d.courierName && <div className="muted small">{pick(lang, 'Livreur : ', 'Courier: ')}{d.courierName}</div>}<div><CloverCell d={d} lang={lang} showTip={tierAtLeast(ctx.tier, 'premium')} /></div>{d.rating ? <div>{'★'.repeat(d.rating)}{d.feedback ? ` — ${d.feedback}` : ''}</div> : null}</div>
          <div className="row no-print" style={{ marginLeft: 'auto', justifyContent: 'flex-end', minWidth: 0, maxWidth: '100%' }}>
            {isOpenDelivery(d) ? (
              <>
                {l.courier && <DeliveryLink deliveryId={d.id} audience="courier" href={l.courier} lang={lang} label={d.label} />}
                {l.track && <DeliveryLink deliveryId={d.id} audience="customer" href={l.track} lang={lang} label={d.label} />}
              </>
            ) : (
              <>
                {l.courier && <a href={l.courier} target="_blank" rel="noopener noreferrer">{pick(lang, 'Lien livreur', 'Courier link')}</a>}
                {l.track && <a href={l.track} target="_blank" rel="noopener noreferrer">{pick(lang, 'Lien client', 'Customer link')}</a>}
              </>
            )}
            {proofs?.has(d.id) && <a href={`/app/proof/${d.id}`}>{pick(lang, 'Preuve', 'Proof')}</a>}
            {can && d.status !== 'delivered' && d.status !== 'cancelled' && <RemoveButton screen={screenStamp(ctx.session)} lang={lang} done="livraison" url={`/api/deliveries?id=${d.id}`} label={pick(lang, 'Annuler', 'Cancel')} who={d.id} confirm={pick(lang, `Annuler la livraison ${who(d, time)} ? Les liens cesseront de fonctionner.`, `Cancel delivery ${who(d, time)}? The links will stop working.`)} />}
          </div>
        </li>
      );
    })}</ul>
  );
}

/** First steps of a new store; the card leaves once a delivery has been handed over. */
async function Start({ ctx }: { ctx: PageCtx }) {
  const { lang, merchantId, tier } = ctx;
  const [recent, settings] = await Promise.all([getStore().list<Delivery>(DELIVERIES, { merchantId: merchantId!, limit: 500 }), getSettings(merchantId!)]);
  const steps: Step[] = [
    { done: recent.length > 0, text: pick(lang, 'Créez votre première livraison', 'Create your first delivery'), href: '/app/new', go: pick(lang, 'Créer', 'Create') },
    { done: recent.some((d) => d.data.status === 'delivered'), text: pick(lang, 'Envoyez les deux liens, puis faites confirmer la remise avec le code du client', 'Send both links, then confirm the handoff with the customer’s code') },
  ];
  if (tierAtLeast(tier, 'premium') && ctx.can('deliveries.settings')) steps.push({ done: !!settings.googleReviewUrl, optional: true, text: pick(lang, 'Ajoutez votre lien d’avis Google', 'Add your Google review link'), href: '/app/reviews', go: pick(lang, 'Ajouter', 'Add') });
  return <FirstSteps lang={lang} steps={steps} />;
}

async function InProgress({ ctx, query }: { ctx: PageCtx; query?: Query }) {
  const { lang, merchantId } = ctx;
  const list = await listBoard(merchantId!);
  const open = list.filter(isOpenDelivery);
  const rated = list.filter((d) => d.rating !== null);
  const q = param(query, 'q'); const status = param(query, 'status');
  const found = open.filter((d) => matches(q, d.label, d.customerFirstName, d.address, d.courierName) && (!status || d.status === status));
  return (
    <>
      {ctx.can('account.devices') && <p className="muted small no-print">{pick(lang, 'Poste de répartition sur un appareil du commerce : ouvrez ', 'Dispatch station on a store device: open ')}<a href="/dispatch">/dispatch</a>{pick(lang, ' et collez une clé créée dans ', ' and paste a key made in ')}<a href="/app/account/devices">{pick(lang, 'Compte → Appareils', 'Account → Devices')}</a>.</p>}
      <Start ctx={ctx} />
      <div className="grid">
        <Stat label={pick(lang, 'Livraisons (24 h)', 'Deliveries (24 h)')} value={count(lang, list.filter((d) => Date.parse(d.createdAt) >= Date.now() - 24 * 3600_000).length)} />
        <Stat label={pick(lang, 'À ramasser', 'To pick up')} value={count(lang, list.filter((d) => d.status === 'created').length)} />
        <Stat label={pick(lang, 'En route', 'On the way')} value={count(lang, list.filter((d) => d.status === 'picked_up').length)} />
        <Stat label={pick(lang, 'Note moyenne', 'Average rating')} value={rated.length ? `${(rated.reduce((t, d) => t + (d.rating ?? 0), 0) / rated.length).toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ★` : '—'} note={`${count(lang, rated.length)} ${pick(lang, 'avis', rated.length === 1 ? 'review' : 'reviews')} · 24 h`} />
      </div>
      {open.length > 0 && <ListTools lang={lang} path="/app" q={q} placeholder={pick(lang, 'Numéro, client, adresse ou livreur', 'Number, customer, address or courier')} found={found.length} total={open.length} choices={[statusChoice(lang, status, ['created', 'picked_up'])]} />}
      <Card title={pick(lang, 'En cours', 'In progress')} icon="truck" right={ctx.can('deliveries.manage') ? <a className="btn" href="/app/new">{pick(lang, 'Nouvelle livraison', 'New delivery')}</a> : undefined}>
        {open.length === 0 ? <Empty icon="truck">{pick(lang, 'Aucune livraison en cours. Créez-en une avec « Nouvelle livraison ».', 'No delivery in progress. Create one with “New delivery”.')}</Empty> : found.length === 0 ? <Empty icon="truck">{pick(lang, 'Aucun résultat.', 'No result.')}</Empty> : <DeliveryCopyScope><Table ctx={ctx} list={found} actions /></DeliveryCopyScope>}
      </Card>
    </>
  );
}

function NewDelivery({ ctx }: { ctx: PageCtx }) {
  const { lang } = ctx;
  return (
    <Card title={pick(lang, 'Nouvelle livraison', 'New delivery')} icon="plus" sub={pick(lang, 'Envoyez le premier lien au livreur, le second au client. Aucun téléphone n’est gardé.', 'Send the first link to the courier, the second to the customer. No phone number is kept.')}>
      {/* The two links given after creation are long and have no space: without this they widen a narrow phone. */}
      <div style={{ overflowWrap: 'anywhere' }}>
      <CutNotice lang={lang} rules={{ label: { max: 40 }, orderRef: { max: 40 }, customerFirstName: { max: 30 }, address: { max: 200 } }}><ApiForm action="/api/deliveries" lang={lang} extra={{ forMerchant: screenStamp(ctx.session), once: crypto.randomUUID() }} fields={[
        { name: 'label', label: pick(lang, 'Numéro de commande', 'Order number'), required: true },
        { name: 'orderRef', label: pick(lang, 'ID commande Clover (facultatif : état de paiement, montant et pourboire lus dans Clover)', 'Clover order ID (optional: payment state, amount and tip read from Clover)') },
        { name: 'customerFirstName', label: pick(lang, 'Prénom du client', 'Customer first name') },
        { name: 'address', label: pick(lang, 'Adresse', 'Address') },
      ]} submit={pick(lang, 'Créer les liens', 'Create the links')}
        result={pick(lang, '{twin?Attention : une autre livraison des dernières 24 h porte ce numéro.\n|}{unread?Attention : commande non lue dans Clover (ID à vérifier, ou Clover ne répond pas) : paiement et pourboire manquent pour l’instant.\n|}Livreur : {delivery.links.courier}\nClient : {delivery.links.track}', '{twin?Warning: another delivery of the last 24 h has this number.\n|}{unread?Warning: order not read from Clover (check the ID, or Clover is not answering): payment and tip are missing for now.\n|}Courier: {delivery.links.courier}\nCustomer: {delivery.links.track}')} /></CutNotice>
      </div>
    </Card>
  );
}

/** Rows drawn at once: the totals use every delivery, the list stays usable on a phone. */
const SHOWN = 50;

/** The status filter of the delivery lists, with the same words as the badges. */
const statusChoice = (lang: 'fr' | 'en', value: string, among: Array<keyof typeof STATUS>): Choice => ({
  name: 'status', label: pick(lang, 'État', 'Status'), value, options: [['', pick(lang, 'Tous', 'All')], ...among.map((s): [string, string] => [s, pick(lang, STATUS[s][0], STATUS[s][1])])],
});

async function History({ ctx, days, query }: { ctx: PageCtx; days: 1 | 7 | 30; query?: Query }) {
  const { lang, merchantId } = ctx;
  const list = await listDeliveries(merchantId!, days * 24);
  const q = param(query, 'q'); const status = param(query, 'status');
  const found = list.filter((d) => matches(q, d.label, d.customerFirstName, d.address, d.courierName) && (!status || d.status === status));
  const proofs = tierAtLeast(ctx.tier, 'vip') && ctx.can('deliveries.proof') ? await proofIds(merchantId!, found.slice(0, SHOWN).map((d) => d.id)) : undefined;
  const periodHref = (period: 1 | 7 | 30, keepFilters = true) => {
    const params = new URLSearchParams();
    if (period !== 1) params.set('days', String(period));
    if (keepFilters && q) params.set('q', q);
    if (keepFilters && status) params.set('status', status);
    const search = params.toString();
    return search ? `/app/deliveries?${search}` : '/app/deliveries';
  };
  return (
    <>
    <div className="row no-print" role="group" aria-label={pick(lang, 'Période de l’historique', 'History period')} style={{ marginBottom: 16 }}>
      {([1, 7, 30] as const).map((period) => (
        <a key={period} className={`btn${days === period ? '' : ' ghost'}`} href={periodHref(period)} aria-current={days === period ? 'page' : undefined}>
          {period === 1 ? '24 h' : pick(lang, `${period} jours`, `${period} days`)}
        </a>
      ))}
      {list.length === 0 && (q || status) && (
        <a className="btn ghost" href={periodHref(days, false)}>{pick(lang, 'Effacer les filtres', 'Clear filters')}</a>
      )}
    </div>
    {list.length > 0 && <ListTools lang={lang} path="/app/deliveries" keep={days === 1 ? {} : { days: String(days) }} q={q} placeholder={pick(lang, 'Numéro, client, adresse ou livreur', 'Number, customer, address or courier')} found={found.length} total={list.length} choices={[statusChoice(lang, status, ['created', 'picked_up', 'delivered', 'cancelled'])]} />}
    {list.length > 0 && <PrintButton lang={lang} label={pick(lang, 'Imprimer la liste', 'Print the list')} />}
    <Timings lang={lang} list={found} filtered={Boolean(q || status)} />
    <Card title={days === 1 ? pick(lang, 'Dernières 24 heures', 'Last 24 hours') : pick(lang, `${days} derniers jours`, `Last ${days} days`)} icon="list">
      {list.length === 0 ? <Empty icon="truck">{days === 30 ? pick(lang, 'Aucune livraison sur 30 jours. Créez-en une avec « Nouvelle livraison ».', 'No delivery in 30 days. Create one with “New delivery”.') : pick(lang, 'Aucune livraison sur la période. Essayez « 30 jours ».', 'No delivery in the period. Try “30 days”.')}</Empty> : found.length === 0 ? <Empty icon="truck">{pick(lang, 'Aucun résultat.', 'No result.')}</Empty> : (
        <DeliveryCopyScope>
          <Table ctx={ctx} list={found.slice(0, SHOWN)} actions proofs={proofs} />
        </DeliveryCopyScope>
      )}
      {found.length > SHOWN && <p className="muted small">{pick(lang, `Les ${SHOWN} plus récentes sur ${count(lang, found.length)} sont affichées. L’export comptable (forfait VIP) les donne toutes.`, `Showing the ${SHOWN} most recent of ${count(lang, found.length)}. The accounting export (VIP plan) has them all.`)}</p>}
    </Card>
    {days === 30 && <OlderNote lang={lang} />}
    </>
  );
}

function Accounting({ ctx, blocked }: { ctx: PageCtx; blocked: boolean }) {
  const { lang } = ctx;
  return (
    <Card title={pick(lang, 'Export comptable', 'Accounting export')} icon="download" sub={pick(lang, 'Sans nom ni adresse de client. Les montants viennent des commandes Clover liées.', 'No customer name or address. Amounts come from the linked Clover orders.')}>
      {blocked && (
        <p role="alert" className="banner banner-warn">
          {pick(lang,
            'Aucun fichier téléchargé. La demande ne correspond plus à cet écran. Vérifiez le commerce et le compte affichés, puis choisissez de nouveau la période.',
            'No file was downloaded. The request no longer matches this screen. Check the business and account shown, then select the date range again.')}
        </p>
      )}
      <form className="row" action="/api/deliveries/export" method="post">
        <input type="hidden" name="screen" value={screenStamp(ctx.session)} />
        {[7, 31, 92].map((days) => (
          <button key={days} type="submit" name="days" value={days}
            aria-label={pick(lang, `Télécharger le CSV des ${days} derniers jours`, `Download CSV for the last ${days} days`)}>
            {days} {pick(lang, 'jours', 'days')}
          </button>
        ))}
      </form>
    </Card>
  );
}

async function Tips({ ctx, days, query }: { ctx: PageCtx; days: 1 | 7 | 30; query?: Query }) {
  const { lang, merchantId } = ctx;
  const r = await tipsReport(merchantId!, days);
  const period = days === 1 ? pick(lang, 'Dernières 24 heures', 'Last 24 hours') : pick(lang, `${days} derniers jours`, `Last ${days} days`);
  const q = param(query, 'q');
  const couriers = r.byCourier.filter((c) => matches(q, c.name ?? pick(lang, 'Sans nom', 'No name')));
  const tipped = r.rows.filter((d) => matches(q, d.label, d.courierName));
  const handoffFormat = new Intl.DateTimeFormat(lang === 'en' ? 'en-CA' : 'fr-CA', {
    timeZone: appTimeZone(),
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'shortOffset',
  });
  const handoffTime = (value: (typeof tipped)[number]['deliveredAt']) => {
    const date = value == null ? null : new Date(value);
    if (!date || !Number.isFinite(date.getTime())) {
      return pick(lang, 'Heure de remise indisponible', 'Handoff time unavailable');
    }
    return <time dateTime={date.toISOString()}>{handoffFormat.format(date)}</time>;
  };
  return (
    <>
      <div className="row no-print" style={{ marginBottom: 16 }}>
        {([1, 7, 30] as const).map((n) => <a key={n} className={`btn${days === n ? '' : ' ghost'}`} href={n === 1 ? '/app/tips' : `/app/tips?days=${n}`}>{n === 1 ? '24 h' : `${n} ${pick(lang, 'jours', 'days')}`}</a>)}
      </div>
      {r.deliveries > 0 && ctx.can('deliveries.manage') && (
        // Keep the action mounted when the last unread order is resolved.
        <div className="no-print" style={{ marginBottom: 12 }}>
          <ApiForm action="/api/deliveries/sync" extra={{ forMerchant: screenStamp(ctx.session) }} lang={lang} tone="ghost" fields={[]} submit={pick(lang, 'Relire dans Clover', 'Read again from Clover')} result={pick(lang, '{refused?Clover a refusé (trop de demandes) ou n’a pas répondu pour {failed} commande(s) : réessayez dans 30 s. |}{read} commande(s) relue(s), {left} encore à lire ou à payer.', '{refused?Clover refused (too many requests) or did not answer for {failed} order(s): try again in 30 s. |}{read} order(s) read again, {left} still to read or unpaid.')} />
          <p className="muted small" style={{ margin: '4px 0 0' }}>{pick(lang, 'La lecture peut prendre une dizaine de secondes ; le bouton affiche « … » pendant ce temps.', 'Reading can take about ten seconds; the button shows “…” meanwhile.')}</p>
        </div>
      )}
      <div style={{ breakInside: 'avoid' }}>
        {r.unread > 0 && (
          <p role="alert" className="banner banner-warn">
            <strong>{pick(lang, 'Total partiel.', 'Partial total.')}</strong>{' '}
            {r.unread === 1
              ? pick(lang, 'Une commande Clover n’a pas été lue. Son pourboire est exclu du total.', 'One Clover order could not be read. Its tip is excluded from the total.')
              : pick(lang, `${count(lang, r.unread)} commandes Clover n’ont pas été lues. Leurs pourboires sont exclus du total.`, `${count(lang, r.unread)} Clover orders could not be read. Their tips are excluded from the total.`)}
          </p>
        )}
        {q && r.deliveries > 0 && (
          <p className="banner banner-info">
            {pick(lang, 'Le résumé couvre toute la période. Le filtre s’applique uniquement aux tableaux ci-dessous.', 'The summary covers the entire period. Only the tables below are filtered.')}
          </p>
        )}
        <div className="grid">
          <Stat label={pick(lang, 'Pourboires', 'Tips')} value={money(r.totalCents, lang)} note={period} />
          <Stat label={pick(lang, 'Livraisons livrées', 'Delivered')} value={count(lang, r.deliveries)} />
          <Stat label={pick(lang, 'Avec pourboire', 'With a tip')} value={count(lang, r.tippedDeliveries)} note={r.deliveries ? `${Math.round((r.tippedDeliveries / r.deliveries) * 100)} %` : undefined} />
        </div>
      </div>
      {r.deliveries > 0 && <PrintButton lang={lang} label={pick(lang, 'Imprimer le relevé des pourboires', 'Print the tip statement')} />}
      {r.deliveries > 0 && <ListTools lang={lang} path="/app/tips" keep={days === 1 ? {} : { days: String(days) }} q={q} placeholder={pick(lang, 'Livreur ou numéro', 'Courier or number')} found={tipped.length} total={r.rows.length} />}
      <Card title={pick(lang, 'Par livreur', 'Per courier')} icon="users" sub={pick(lang, 'Le prénom que le livreur a donné sur son lien : deux livreurs au même prénom sont additionnés. Les pourboires viennent des paiements de la commande dans Clover.', 'The first name the courier gave on their link: two couriers with the same first name are added together. Tips come from the order’s payments in Clover.')}>
        {r.byCourier.length === 0 ? <Empty icon="money">{pick(lang, 'Aucune livraison livrée sur la période. Les pourboires apparaissent après la remise.', 'No delivered delivery in the period. Tips show after the handoff.')}</Empty> : couriers.length === 0 ? <Empty icon="money">{pick(lang, 'Aucun résultat.', 'No result.')}</Empty> : (
          <div className="table-wrap"><table><thead><tr><th>{pick(lang, 'Livreur', 'Courier')}</th><th className="right">{pick(lang, 'Pourboires', 'Tips')}</th></tr></thead>
            <tbody>{couriers.map((c) => <tr key={c.name ?? '—'}><td style={{ overflowWrap: 'anywhere' }}>{c.name ?? <span className="muted">{pick(lang, 'Sans nom', 'No name')}</span>}<div className="muted small">{pick(lang, `${count(lang, c.deliveries)} livraison${c.deliveries > 1 ? 's' : ''}, ${count(lang, c.tipped)} avec pourboire`, `${count(lang, c.deliveries)} ${c.deliveries === 1 ? 'delivery' : 'deliveries'}, ${count(lang, c.tipped)} with a tip`)}</div></td><td className="right nowrap">{money(c.tipsCents, lang)}</td></tr>)}</tbody></table></div>
        )}
      </Card>
      <Card title={pick(lang, 'Par livraison', 'Per delivery')} icon="list">
        {r.rows.length === 0 ? <Empty icon="money">{pick(lang, 'Aucun pourboire lu dans Clover sur la période. Seules les livraisons liées à un ID de commande Clover en ont.', 'No tip read from Clover in the period. Only deliveries linked to a Clover order ID have one.')}</Empty> : tipped.length === 0 ? <Empty icon="money">{pick(lang, 'Aucun résultat.', 'No result.')}</Empty> : (
          <div className="table-wrap"><table><thead><tr><th>{pick(lang, 'Livraison', 'Delivery')}</th><th className="right">{pick(lang, 'Commande', 'Order')}</th><th className="right">{pick(lang, 'Pourboire', 'Tip')}</th></tr></thead>
            <tbody>{tipped.slice(0, SHOWN).map((d) => <tr key={d.id}><td style={{ overflowWrap: 'anywhere' }}>{d.label}<div className="muted small">{d.courierName ? `${d.courierName} · ` : ''}{handoffTime(d.deliveredAt)}</div></td><td className="right nowrap">{d.clover?.totalCents != null ? money(d.clover.totalCents, lang) : '—'}</td><td className="right nowrap">{money(d.clover?.tipCents ?? 0, lang)}</td></tr>)}</tbody></table></div>
        )}
        {tipped.length > SHOWN && <p className="muted small">{pick(lang, `Les ${SHOWN} plus récentes sur ${count(lang, tipped.length)} sont affichées ; les totaux les comptent toutes.`, `Showing the ${SHOWN} most recent of ${count(lang, tipped.length)}; the totals count them all.`)}</p>}
      </Card>
      {days === 30 && <OlderNote lang={lang} />}
    </>
  );
}

async function Reviews({ ctx, query }: { ctx: PageCtx; query?: Query }) {
  const { lang, merchantId } = ctx;
  const [s, list] = await Promise.all([getSettings(merchantId!), listDeliveries(merchantId!, 7 * 24)]);
  const rated = list.filter((d) => d.rating !== null);
  const q = param(query, 'q'); const note = param(query, 'note');
  const found = rated.filter((d) => (!note || (note === 'low' ? d.rating! <= 3 : d.rating! >= 4)) && matches(q, d.label, d.feedback, d.courierName));
  return (
    <>
      <Card title={pick(lang, 'Où vont les bons avis', 'Where good reviews go')} icon="star" sub={pick(lang, '4–5 étoiles : le client est invité sur votre page Google. 1–3 : l’avis reste ici, privé, pour vous.', '4–5 stars: the customer is invited to your Google page. 1–3: the review stays here, private, for you.')}>
        {ctx.can('deliveries.settings')
          ? <BoundNotice lang={lang} rules={{ googleReviewUrl: { kind: 'https' } }}><ApiForm action="/api/deliveries/settings" extra={{ forMerchant: screenStamp(ctx.session) }} method="PUT" fields={[{ name: 'googleReviewUrl', label: pick(lang, 'Lien d’avis Google', 'Google review link'), type: 'url', defaultValue: s.googleReviewUrl ?? '' }]} submit={pick(lang, 'Enregistrer', 'Save')} done={pick(lang, 'Enregistré.', 'Saved.')} /></BoundNotice>
          : <p className="muted">{s.googleReviewUrl ?? pick(lang, 'Aucun lien pour l’instant.', 'No link yet.')}</p>}
      </Card>
      <Card title={pick(lang, 'Pourboire en ligne', 'Online tip')} icon="money" sub={pick(lang, 'Votre lien de paiement Clover. Le client le voit une fois la commande livrée. TR4CKER ne touche pas l’argent, et ces montants n’apparaissent pas dans l’écran Pourboires.', 'Your Clover payment link. The customer sees it once the order is delivered. TR4CKER never handles the money, and these amounts do not show on the Tips screen.')}>
        {ctx.can('deliveries.settings')
          ? <BoundNotice lang={lang} rules={{ tipUrl: { kind: 'https', host: 'clover.com' } }}><ApiForm action="/api/deliveries/settings" method="PUT" lang={lang} extra={{ which: 'tip', forMerchant: screenStamp(ctx.session) }} fields={[{ name: 'tipUrl', label: pick(lang, 'Lien Clover pour le pourboire (vide pour le retirer)', 'Clover tip link (empty to remove it)'), type: 'url', defaultValue: s.tipUrl ?? '' }]} submit={pick(lang, 'Enregistrer', 'Save')} done={pick(lang, 'Lien de pourboire enregistré.', 'Tip link saved.')} /></BoundNotice>
          : <p className="muted" style={{ overflowWrap: 'anywhere' }}>{s.tipUrl ?? pick(lang, 'Aucun lien pour l’instant.', 'No link yet.')}</p>}
      </Card>
      {rated.length > 0 && <ListTools lang={lang} path="/app/reviews" q={q} placeholder={pick(lang, 'Numéro, livreur ou commentaire', 'Number, courier or comment')} found={found.length} total={rated.length} choices={[{ name: 'note', label: pick(lang, 'Note', 'Rating'), value: note, options: [['', pick(lang, 'Toutes', 'All')], ['low', pick(lang, '1 à 3 étoiles', '1 to 3 stars')], ['high', pick(lang, '4 et 5 étoiles', '4 and 5 stars')]] }]} />}
      <Card title={pick(lang, 'Avis des 7 derniers jours', 'Reviews of the last 7 days')} icon="chat" right={<Badge>{count(lang, rated.length)}</Badge>}>
        {rated.length === 0 ? <Empty icon="star">{pick(lang, 'Aucun avis pour l’instant. Le client peut en laisser un sur sa page de suivi après la remise.', 'No review yet. The customer can leave one on the tracking page after the handoff.')}</Empty> : found.length === 0 ? <Empty icon="star">{pick(lang, 'Aucun résultat.', 'No result.')}</Empty> : (
          <div className="table-wrap"><table><thead><tr><th>#</th><th>{pick(lang, 'Note', 'Rating')}</th><th>{pick(lang, 'Commentaire (privé)', 'Comment (private)')}</th></tr></thead>
            <tbody>{found.map((d) => <tr key={d.id}><td style={{ overflowWrap: 'anywhere' }}>{d.label}<div className="muted small">{[d.customerFirstName, new Date(d.createdAt).toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: appTimeZone() })].filter(Boolean).join(' · ')}</div></td><td>{'★'.repeat(d.rating ?? 0)}</td><td style={{ overflowWrap: 'anywhere' }}>{d.feedback ?? '—'}</td></tr>)}</tbody></table></div>
        )}
      </Card>
    </>
  );
}
