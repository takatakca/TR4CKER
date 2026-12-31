// The frame of TR4CKER's public pages (customer tracking, courier link): the FR / EN / ES choice always visible at the
// top, the page, the Québec Law 25 notice (who is in charge, what is kept and for how long, your rights) and the small
// help bubble at the bottom right. App-owned: the suite's shared layout is not touched.
import type { ReactNode } from 'react';
import { HelpBubble } from './HelpBubble';
import { LANG_NAMES, PLANGS, PRIVACY, tr, type PLang } from '@/lib/domain/public-i18n';

export type Audience = 'customer' | 'courier';

export function LangBar({ lang, back }: { lang: PLang; back: string | null }) {
  return (
    <nav aria-label={tr(lang, 'Langue', 'Language', 'Idioma')} style={{ position: 'sticky', top: 0, zIndex: 40, display: 'flex', justifyContent: 'flex-end', gap: 6, padding: '8px 0', background: 'var(--navy)' }}>
      {PLANGS.map((l) => {
        const here = l === lang;
        const style = { padding: '4px 10px', borderRadius: 999, fontSize: 13, fontWeight: 700, textDecoration: 'none', border: `1px solid ${here ? 'var(--blue)' : 'var(--line-strong)'}`, color: here ? 'var(--white)' : 'var(--silver)', background: here ? 'rgba(31,139,255,.18)' : 'transparent' };
        return back && !here
          ? <a key={l} href={`/api/track/lang?lang=${l}&back=${encodeURIComponent(back)}`} lang={l} hrefLang={l} title={LANG_NAMES[l]} rel="nofollow" style={style}>{l.toUpperCase()}</a>
          : <span key={l} lang={l} title={LANG_NAMES[l]} aria-current={here ? 'true' : undefined} style={style}>{l.toUpperCase()}</span>;
      })}
    </nav>
  );
}

function PrivacyNotice({ lang, audience }: { lang: PLang; audience: Audience }) {
  const p = PRIVACY;
  const what = audience === 'customer'
    ? tr(lang,
      'Renseignements utilisés : votre prénom et l’adresse de livraison inscrits par le restaurant, la position du livreur pendant le trajet, le code de remise à six chiffres, puis la note et le commentaire si vous en laissez un. Fins : vous montrer où en est votre livraison, confirmer la remise et transmettre votre avis au restaurant.',
      'Information used: your first name and the delivery address entered by the restaurant, the courier’s position during the trip, the six-digit handoff code, then the rating and comment if you leave one. Purposes: show you where your delivery is, confirm the handoff and pass your review to the restaurant.',
      'Datos utilizados: su nombre y la dirección de entrega ingresados por el restaurante, la ubicación del repartidor durante el trayecto, el código de entrega de seis dígitos y, si deja una, la calificación y el comentario. Fines: mostrarle el avance de su entrega, confirmar la entrega y transmitir su opinión al restaurante.')
    : tr(lang,
      'Renseignements utilisés : le prénom que vous donnez (facultatif) et la position de ce téléphone, seulement entre « Ramassée » et « Livrée », toutes les 20 secondes. Fins : montrer au client où en est sa livraison et additionner les pourboires par livreur pour le restaurant.',
      'Information used: the first name you give (optional) and this phone’s position, only between “Picked up” and “Delivered”, every 20 seconds. Purposes: show the customer where their delivery is and add up tips per courier for the restaurant.',
      'Datos utilizados: el nombre que usted indique (opcional) y la ubicación de este teléfono, solo entre «Recogido» y «Entregado», cada 20 segundos. Fines: mostrar al cliente el avance de su entrega y sumar las propinas por repartidor para el restaurante.');
  const keep = tr(lang,
    'Conservation : la position est effacée à la livraison (au plus tard 6 h après sa dernière mise à jour); ce lien et le code cessent de fonctionner 48 h après la fin de la livraison; le prénom du client et l’adresse sont effacés 30 jours après. Aucun témoin publicitaire ni outil de mesure sur cette page : seul votre choix de langue est gardé.',
    'Retention: the position is erased at delivery (at the latest 6 h after its last update); this link and the code stop working 48 h after the delivery ends; the customer’s first name and address are erased 30 days after. No advertising cookie or analytics on this page: only your language choice is kept.',
    'Conservación: la ubicación se borra al entregar (a más tardar 6 h después de su última actualización); este enlace y el código dejan de funcionar 48 h después de terminar la entrega; el nombre del cliente y la dirección se borran 30 días después. Sin cookies publicitarias ni herramientas de medición en esta página: solo se guarda su elección de idioma.');
  return (
    <details style={{ marginTop: 28, fontSize: 13.5 }} className="muted">
      <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{tr(lang, 'Vos renseignements personnels (Loi 25)', 'Your personal information (Québec Law 25)', 'Sus datos personales (Ley 25 de Quebec)')}</summary>
      <p>{tr(lang, 'Le restaurant utilise TR4CKER by TAKATAK pour suivre ses propres livraisons.', 'The restaurant uses TR4CKER by TAKATAK to track its own deliveries.', 'El restaurante usa TR4CKER by TAKATAK para seguir sus propias entregas.')} {what}</p>
      <p>{keep}</p>
      <p>
        {tr(lang, 'Responsable de la protection des renseignements personnels', 'Person in charge of the protection of personal information', 'Responsable de la protección de los datos personales')} : <strong>{p.officer}</strong>.{' '}
        {tr(lang, 'Pour consulter, faire corriger ou supprimer vos renseignements, ou retirer votre consentement : écrivez à', 'To see, correct or delete your information, or withdraw your consent: write to', 'Para consultar, corregir o eliminar sus datos, o retirar su consentimiento: escriba a')}{' '}
        <a href={`mailto:${p.email}?subject=${encodeURIComponent(`TR4CKER — Loi 25 — ${p.officer}`)}`}>{p.email}</a> {tr(lang, `(à l’attention de ${p.officer}) ou appelez le`, `(attention ${p.officer}) or call`, `(a la atención de ${p.officer}) o llame al`)} <a href={`tel:${p.phone.replace(/[^+\d]/g, '')}`}>{p.phone}</a>.{' '}
        {tr(lang, 'Vous pouvez aussi porter plainte à la Commission d’accès à l’information du Québec.', 'You may also file a complaint with the Commission d’accès à l’information du Québec.', 'También puede presentar una queja ante la Commission d’accès à l’information du Québec.')}
      </p>
      <p><a href={p.policyFr} lang="fr">Politique de confidentialité</a> · <a href={p.policyEn} lang="en">Privacy policy</a></p>
    </details>
  );
}

export function PublicFrame({ lang, back, audience, help, children }: { lang: PLang; back: string | null; audience: Audience; help: Array<[string, string]>; children: ReactNode }) {
  return (
    <main lang={lang} style={{ paddingBottom: 88 , overflowWrap: 'anywhere' }}>
      <LangBar lang={lang} back={back} />
      {children}
      <PrivacyNotice lang={lang} audience={audience} />
      <HelpBubble label={tr(lang, 'Aide', 'Help', 'Ayuda')} close={tr(lang, 'Fermer', 'Close', 'Cerrar')} title={tr(lang, 'Aide', 'Help', 'Ayuda')} items={help} />
    </main>
  );
}
