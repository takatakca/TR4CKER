// A count on screen, with the thousands separator of the language. Display only.
export const count = (lang: 'fr' | 'en' | 'es', n: number) => n.toLocaleString(lang === 'en' ? 'en-CA' : lang === 'es' ? 'es-ES' : 'fr-CA');
