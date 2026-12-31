import type { Metadata } from 'next';
import { Courier } from '@/components/Courier';
import { PublicFrame } from '@/components/PublicFrame';
import { byToken } from '@/lib/domain/deliveries';
import { getMerchant, merchantTier } from '@/lib/clover/oauth';
import { locale, safeBack, tr } from '@/lib/domain/public-i18n';
import { paymentLine, publicPageLang } from '@/lib/domain/public-page';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'TR4CKER — Livreur / Courier / Repartidor', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function CourierPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lang = await publicPageLang();
  const f = await byToken(token, 'courier');
  const help: Array<[string, string]> = [
    [tr(lang, '1. Au ramassage', '1. At pickup', '1. Al recoger'), tr(lang, 'Écrivez votre prénom si vous voulez que vos pourboires vous soient comptés, puis touchez « Ramassée ». Votre téléphone demande la permission de partager la position.', 'Type your first name if you want your tips counted for you, then tap “Picked up”. Your phone asks permission to share its location.', 'Escriba su nombre si quiere que se le cuenten las propinas y toque «Recogido». Su teléfono pide permiso para compartir la ubicación.')],
    [tr(lang, '2. Pendant le trajet', '2. On the way', '2. En camino'), tr(lang, 'Gardez cette page ouverte : la position est envoyée toutes les 20 secondes au client, seulement jusqu’à « Livrée ».', 'Keep this page open: the position goes to the customer every 20 seconds, only until “Delivered”.', 'Mantenga esta página abierta: la ubicación se envía al cliente cada 20 segundos, solo hasta «Entregado».')],
    [tr(lang, '3. À la porte', '3. At the door', '3. En la puerta'), tr(lang, 'Demandez au client le code à six chiffres affiché sur sa page de suivi, entrez-le, puis touchez « Livrée ». Après 5 codes erronés, attendez 15 minutes.', 'Ask the customer for the six-digit code shown on their tracking page, enter it, then tap “Delivered”. After 5 wrong codes, wait 15 minutes.', 'Pida al cliente el código de seis dígitos que aparece en su página de seguimiento, ingréselo y toque «Entregado». Tras 5 códigos erróneos, espere 15 minutos.')],
    [tr(lang, 'Signature ou photo', 'Signature or photo', 'Firma o foto'), tr(lang, 'Si la page le propose, vous pouvez ajouter une signature ou une photo du colis avant « Livrée ». C’est facultatif.', 'If the page offers it, you can add a signature or a photo of the parcel before “Delivered”. It is optional.', 'Si la página lo ofrece, puede agregar una firma o una foto del paquete antes de «Entregado». Es opcional.')],
    [tr(lang, 'Un problème ?', 'A problem?', '¿Un problema?'), tr(lang, 'Appelez le restaurant qui vous a envoyé ce lien.', 'Call the restaurant that sent you this link.', 'Llame al restaurante que le envió este enlace.')],
  ];
  if (!f) {
    return (
      <PublicFrame lang={lang} back={null} audience="courier" help={help}>
        <h1>TR4CKER</h1>
        <p>{tr(lang, 'Lien inconnu ou expiré.', 'Unknown or expired link.', 'Enlace desconocido o vencido.')}</p>
      </PublicFrame>
    );
  }
  const fmt = (c: number) => new Intl.NumberFormat(locale(lang), { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol' }).format(c / 100);
  const allowProof = merchantTier(await getMerchant(f.merchantId)) === 'vip';
  return (
    <PublicFrame lang={lang} back={safeBack(`/c/${token}`)} audience="courier" help={help}>
      <Courier allowProof={allowProof} token={token} label={f.d.label} initial={f.d.status} address={f.d.status === 'created' || f.d.status === 'picked_up' ? f.d.address : null} requiresPin={!!f.d.recipientPinHash}
        lang={lang} courierName={f.d.courierName ?? null} payment={paymentLine(f.d.clover, lang, fmt)} />
    </PublicFrame>
  );
}
