import { ageLabel } from '@/lib/domain/age';
import type { Metadata } from 'next';
import { ArrivalNotice } from '@/components/ArrivalNotice';
import { Feedback } from '@/components/Feedback';
import { TipPrompt } from '@/components/TipPrompt';
import { PublicFrame } from '@/components/PublicFrame';
import { getMerchant, merchantTier } from '@/lib/clover/oauth';
import { byToken, getSettings, recipientPinForCustomer } from '@/lib/domain/deliveries';
import { tierAtLeast } from '@/lib/app';
import { locale, safeBack, tr } from '@/lib/domain/public-i18n';
import { paymentLine, publicPageLang } from '@/lib/domain/public-page';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Suivi de livraison / Delivery tracking / Seguimiento de entrega', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lang = await publicPageLang();
  const f = await byToken(token, 'track');
  const back = f ? safeBack(`/t/${token}`) : null;
  const restaurant = f ? (await getMerchant(f.merchantId))?.name ?? null : null;
  const help: Array<[string, string]> = [
    [tr(lang, 'Où est ma commande ?', 'Where is my order?', '¿Dónde está mi pedido?'), tr(lang, 'Cette page se met à jour toute seule toutes les 20 secondes. Pendant le trajet, « Voir sur la carte » montre la dernière position du livreur.', 'This page updates by itself every 20 seconds. On the way, “See on the map” shows the courier’s last position.', 'Esta página se actualiza sola cada 20 segundos. Durante el trayecto, «Ver en el mapa» muestra la última ubicación del repartidor.')],
    [tr(lang, 'À quoi sert le code à six chiffres ?', 'What is the six-digit code for?', '¿Para qué sirve el código de seis dígitos?'), tr(lang, 'Montrez-le au livreur à la porte : il l’entre pour confirmer que la commande vous a été remise. Ne le donnez à personne d’autre.', 'Show it to the courier at the door: they enter it to confirm the order was handed to you. Do not give it to anyone else.', 'Muéstrelo al repartidor en la puerta: él lo ingresa para confirmar que se le entregó el pedido. No se lo dé a nadie más.')],
    [tr(lang, 'Un problème avec la commande ?', 'A problem with the order?', '¿Un problema con el pedido?'), restaurant
      ? tr(lang, `Communiquez directement avec ${restaurant} : c’est le restaurant qui prépare et livre votre commande.`, `Contact ${restaurant} directly: the restaurant prepares and delivers your order.`, `Comuníquese directamente con ${restaurant}: el restaurante prepara y entrega su pedido.`)
      : tr(lang, 'Communiquez directement avec le restaurant : c’est lui qui prépare et livre votre commande.', 'Contact the restaurant directly: it prepares and delivers your order.', 'Comuníquese directamente con el restaurante: él prepara y entrega su pedido.')],
    [tr(lang, 'Vos renseignements', 'Your information', 'Sus datos'), tr(lang, 'Voir « Vos renseignements personnels (Loi 25) » au bas de la page.', 'See “Your personal information (Québec Law 25)” at the bottom of the page.', 'Vea «Sus datos personales (Ley 25 de Quebec)» al final de la página.')],
  ];
  if (!f) {
    return (
      <PublicFrame lang={lang} back={null} audience="customer" help={help}>
        <h1>TR4CKER</h1>
        <p>{tr(lang, 'Lien inconnu ou expiré.', 'Unknown or expired link.', 'Enlace desconocido o vencido.')}</p>
      </PublicFrame>
    );
  }
  const d = f.d;
  const handoffPin = await recipientPinForCustomer(token);
  // Only once delivered, and only while the plan that includes it is active.
  const tipUrl = d.status === 'delivered' && tierAtLeast(merchantTier(await getMerchant(f.merchantId)), 'premium') ? (await getSettings(f.merchantId)).tipUrl : null;
  const steps: Array<[boolean, string]> = [
    [true, tr(lang, 'Commande reçue', 'Order received', 'Pedido recibido')],
    [d.status === 'picked_up' || d.status === 'delivered', tr(lang, 'En route', 'On the way', 'En camino')],
    [d.status === 'delivered', tr(lang, 'Livrée', 'Delivered', 'Entregado')],
  ];
  const ago = d.lastPos ? Math.max(0, Math.round((Date.now() - Date.parse(d.lastPos.at)) / 60000)) : null;
  const fmt = (c: number) => new Intl.NumberFormat(locale(lang), { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol' }).format(c / 100);
  const pay = d.status === 'delivered' || d.status === 'cancelled' ? null : paymentLine(d.clover, lang, fmt);
  return (
    <PublicFrame lang={lang} back={back} audience="customer" help={help}>
      {d.status !== 'delivered' && d.status !== 'cancelled' && <meta httpEquiv="refresh" content="20" />}
      <p className="muted">TR4CKER{restaurant ? ` · ${restaurant}` : ''}</p>
      <h1>{d.customerFirstName ? tr(lang, `Bonjour ${d.customerFirstName} !`, `Hi ${d.customerFirstName}!`, `¡Hola, ${d.customerFirstName}!`) : tr(lang, 'Votre livraison', 'Your delivery', 'Su entrega')} · {d.label}</h1>
      <ArrivalNotice lang={lang} id={d.id} status={d.status === 'picked_up' && d.arrivingAt ? 'arriving' : d.status} label={d.label} />
      {d.status === 'cancelled' ? <p className="banner banner-warn">{tr(lang, 'Cette livraison a été annulée.', 'This delivery was cancelled.', 'Esta entrega fue cancelada.')}</p> : (
        <ol>{steps.map(([doneStep, text]) => <li key={text} style={{ fontWeight: doneStep ? 800 : 400, color: doneStep ? 'var(--white)' : 'var(--silver)' }}>{doneStep ? '✓ ' : ''}{text}</li>)}</ol>
      )}
      {pay && <p className="banner banner-info">{pay}</p>}
      {handoffPin && (
        <section className="card" aria-label={tr(lang, 'Code de remise', 'Handoff code', 'Código de entrega')}>
          <p>{tr(lang, 'Pour confirmer la remise, montrez ce code à six chiffres au livreur.', 'To confirm handoff, show this six-digit code to your courier.', 'Para confirmar la entrega, muestre este código de seis dígitos al repartidor.')}</p>
          <p style={{ fontSize: 36, fontWeight: 800, letterSpacing: 8, fontVariantNumeric: 'tabular-nums' }}>{handoffPin}</p>
        </section>
      )}
      {d.status === 'picked_up' && d.lastPos && (
        <p>{tr(lang, 'Position du livreur', 'Courier position', 'Ubicación del repartidor')} ({ageLabel(lang, ago ?? 0)}) · <a href={`https://www.openstreetmap.org/?mlat=${d.lastPos.lat}&mlon=${d.lastPos.lng}#map=16/${d.lastPos.lat}/${d.lastPos.lng}`} target="_blank" rel="noreferrer">{tr(lang, 'Voir sur la carte', 'See on the map', 'Ver en el mapa')}</a></p>
      )}
      {tipUrl && d.rating === null && <TipPrompt lang={lang} id={d.id} url={tipUrl} />}
      {tipUrl && (
        <section className="card" aria-label={tr(lang, 'Pourboire', 'Tip', 'Propina')} style={{ marginBottom: 12 }}>
          <p>{tr(lang, 'Vous voulez laisser un pourboire ?', 'Would you like to leave a tip?', '¿Desea dejar una propina?')}</p>
          <p><a className="btn" href={tipUrl} target="_blank" rel="noopener noreferrer">{tr(lang, 'Laisser un pourboire', 'Leave a tip', 'Dejar propina')}</a></p>
          <p className="muted small">{tr(lang, 'Le paiement se fait sur la page Clover du restaurant.', 'You pay on the restaurant’s Clover page.', 'El pago se hace en la página Clover del restaurante.')}</p>
        </section>
      )}
      {d.status === 'delivered' && (d.rating === null ? <Feedback token={token} lang={lang} /> : <p className="muted">{tr(lang, 'Merci pour votre avis !', 'Thank you for your review!', '¡Gracias por su opinión!')}</p>)}
    </PublicFrame>
  );
}
