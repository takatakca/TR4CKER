// A number of minutes said the way a person would: minutes, then hours, then days. Display only.
export function ageLabel(lang: 'fr' | 'en' | 'es', minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
  const days = Math.floor(minutes / 1440); const hours = Math.floor((minutes % 1440) / 60);
  return `${days} ${lang === 'fr' ? 'j' : 'd'}${hours ? ` ${hours} h` : ''}`;
}
