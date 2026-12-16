// What the public pages (customer /t/…, courier /c/…) need from the request: the visitor's language.
import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, publicLang, type PLang } from './public-i18n';

export async function publicPageLang(): Promise<PLang> {
  const c = await cookies();
  const h = await headers();
  return publicLang(c.get(LANG_COOKIE)?.value, c.get('lang')?.value, h.get('accept-language'));
}

/** The linked Clover order in a sentence for the customer or the courier: paid, or what is left to collect. */
export function paymentLine(o: { paymentState: string | null; totalCents: number | null; paidCents: number; missing?: boolean } | null | undefined, lang: PLang, fmt: (cents: number) => string): string | null {
  if (!o || o.missing) return null;
  if (o.paymentState === 'PAID') return lang === 'en' ? 'Order paid.' : lang === 'es' ? 'Pedido pagado.' : 'Commande payée.';
  if ((o.paymentState === 'OPEN' || o.paymentState === 'PARTIALLY_PAID') && o.totalCents !== null) {
    const due = fmt(Math.max(0, o.totalCents - o.paidCents));
    return lang === 'en' ? `To pay at the door: ${due}.` : lang === 'es' ? `A pagar en la puerta: ${due}.` : `À payer à la porte : ${due}.`;
  }
  return null;
}
