// TR4CKER dashboard error messages in the person's language (the domain keeps answering in English: tests and logs).
import { langFrom, type Lang } from '../core/i18n';

const FR: Record<string, string> = {
  'Give the delivery a label (order number).': 'Entrez le numéro de commande.',
  'Address must be https.': 'Le lien doit commencer par https://',
  'The tip link must be an https address on clover.com.': 'Le lien de pourboire doit être une adresse https sur clover.com.',
  'Address is not valid.': 'Ce lien n’est pas valide.',
  'This value cannot be read.': 'Cette valeur n’est pas lisible.',
  'JSON body required': 'Requête incomplète.',
  'Not found or already delivered': 'Livraison introuvable ou déjà livrée : rafraîchissez la page.',
  'Not saved': 'Non enregistré.',
};

export const say = (lang: Lang, message: string) => (lang === 'en' ? message : FR[message] ?? message);

export function langOf(req: Request): Lang {
  const cookie = /(?:^|;\s*)lang=(fr|en)\b/.exec(req.headers.get('cookie') ?? '')?.[1];
  return langFrom(cookie, req.headers.get('accept-language'));
}
