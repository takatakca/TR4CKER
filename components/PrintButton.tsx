'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Prints the screen (or saves it as a PDF from the print window) without the menu, forms and buttons.
const CSS = `@media print {
  .side, .bar, .no-print, .week-nav a, button, form, summary { display: none !important; }
  .shell { display: block !important; }
  body, main, .card, .frame, .content { background: #fff !important; box-shadow: none !important; }
  body * { color: #000 !important; border-color: #bbb !important; }
  a { text-decoration: none !important; }
  .card { break-inside: auto; } tr, li { break-inside: avoid; }
}`;

export function PrintButton({ label, lang }: { label: string; lang: 'fr' | 'en' }) {
  const [unavailable, setUnavailable] = useState(false);
  const opened = useRef(new Set<HTMLDetailsElement>());

  const restore = useCallback(() => {
    for (const section of opened.current) section.open = false;
    opened.current.clear();
  }, []);

  useEffect(() => {
    // A native print shortcut and the button should prepare exactly the same content.
    const prepare = () => {
      setUnavailable(false);
      for (const section of document.querySelectorAll<HTMLDetailsElement>('main details:not([open])')) {
        // Leave screen-only help and mutually exclusive accordion groups alone.
        if (section.closest('.no-print, [hidden], form') || section.getAttribute('name')) continue;
        opened.current.add(section);
        section.open = true;
      }
    };
    window.addEventListener('beforeprint', prepare);
    window.addEventListener('afterprint', restore);
    return () => {
      window.removeEventListener('beforeprint', prepare);
      window.removeEventListener('afterprint', restore);
      restore();
    };
  }, [restore]);

  function requestPrint() {
    setUnavailable(false);
    try {
      if (typeof window.print !== 'function') {
        setUnavailable(true);
        return;
      }
      // Some browsers return before the preview closes. Restore on afterprint.
      window.print();
    } catch {
      restore();
      setUnavailable(true);
    }
  }

  return (
    <>
      <style>{CSS}</style>
      <div className="no-print" style={{ marginBlock: '1em' }}>
        <button type="button" className="ghost" onClick={requestPrint}>{label}</button>
        {unavailable && (
          <p role="alert" className="banner banner-warn" style={{ marginTop: 8 }}>
            {lang === 'en'
              ? 'This browser could not open the print dialog. Try Print from the browser menu or open this page in another browser.'
              : 'Impossible d’ouvrir la fenêtre d’impression. Essayez « Imprimer » dans le menu du navigateur ou ouvrez cette page dans un autre navigateur.'}
          </p>
        )}
      </div>
    </>
  );
}
