'use client';

// Shown instead of the framework's English error page when one of the app's own pages cannot be built (for example
// the database is unreachable). No technical detail; the language follows the visitor's choice or browser.
import { useEffect, useState } from 'react';
import { LANG_COOKIE, publicLang, type PLang } from '@/lib/domain/public-i18n';

function pageLanguage(spanish: boolean): PLang {
  let cookies: string[] = [];
  try {
    cookies = document.cookie.split(';').map((part) => part.trim());
  } catch {
    // An embedded browser may block cookie access even while offline.
  }
  const read = (name: string) => cookies.find((part) => part.startsWith(name + '='))?.slice(name.length + 1);
  const shared = read('lang');
  if (spanish) {
    const browser = navigator.languages?.join(',') || navigator.language;
    return publicLang(read(LANG_COOKIE), shared, browser);
  }
  // The merchant interface has its own FR/EN preference.
  if (shared === 'fr' || shared === 'en') return shared;
  return navigator.language?.slice(0, 2).toLowerCase() === 'en' ? 'en' : 'fr';
}

const TEXT: Record<PLang, [string, string, string]> = {
  fr: ['Page indisponible pour le moment.', 'Nouvel essai automatique dans 30 secondes.', 'Réessayer'],
  en: ['This page is unavailable right now.', 'This page will retry automatically in 30 seconds.', 'Try again'],
  es: ['Página no disponible por el momento.', 'Se volverá a intentar automáticamente en 30 segundos.', 'Reintentar'],
};

export function Down({ spanish = false }: { spanish?: boolean }) {
  const [lang, setLang] = useState<PLang>('fr');
  useEffect(() => {
    // Retrying must never depend on access to the visitor's preferences.
    setLang(pageLanguage(spanish));
  }, [spanish]);

  useEffect(() => {
    const again = setTimeout(() => window.location.reload(), 30_000);
    return () => clearTimeout(again);
  }, []);
  const [title, wait, button] = TEXT[lang];
  return (
    <main lang={lang} style={{ maxWidth: 520, margin: '0 auto', padding: 24 }}>
      <div role="alert" className="card" style={{ padding: 24 }}>
        <h1 style={{ fontSize: 22 }}>{title}</h1>
        <p className="muted">{wait}</p>
        <button type="button" onClick={() => window.location.reload()}>{button}</button>
      </div>
    </main>
  );
}
