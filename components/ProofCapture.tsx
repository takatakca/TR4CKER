'use client';

// The courier's optional proof of handoff: a signature drawn with a finger and one photo, shrunk on the phone.
import { useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import type { PLang } from '@/lib/domain/public-i18n';

const T = (lang: PLang, fr: string, en: string, es: string) => (lang === 'en' ? en : lang === 'es' ? es : fr);

export function ProofCapture({ lang, value }: { lang: PLang; value: MutableRefObject<{ signature?: string; photo?: string }> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [photoName, setPhotoName] = useState('');
  const t = (fr: string, en: string, es: string) => T(lang, fr, en, es);

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) * (e.currentTarget.width / r.width), (e.clientY - r.top) * (e.currentTarget.height / r.height)] as const;
  };
  function down(e: PointerEvent<HTMLCanvasElement>) {
    const g = canvas.current!.getContext('2d')!;
    drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId);
    g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(...point(e));
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const g = canvas.current!.getContext('2d')!; g.lineTo(...point(e)); g.stroke();
  }
  function up() {
    if (!drawing.current) return;
    drawing.current = false; value.current.signature = canvas.current!.toDataURL('image/png');
  }
  function clear() {
    const c = canvas.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); delete value.current.signature;
  }
  async function photo(file: File | undefined) {
    delete value.current.photo; setPhotoName('');
    if (!file) return;
    const img = await createImageBitmap(file).catch(() => null);
    if (!img) return;
    const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    value.current.photo = c.toDataURL('image/jpeg', 0.6); setPhotoName(file.name);
  }
  return (
    <details style={{ margin: '12px 0' }}>
      <summary>{t('Signature ou photo (facultatif)', 'Signature or photo (optional)', 'Firma o foto (opcional)')}</summary>
      <p className="muted small">{t('Gardées 30 jours comme preuve de remise. Ne photographiez pas de personne.', 'Kept 30 days as proof of delivery. Do not photograph a person.', 'Se guardan 30 días como prueba de entrega. No fotografíe a ninguna persona.')}</p>
      <canvas ref={canvas} width={600} height={200} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        aria-label={t('Zone de signature', 'Signature area', 'Área de firma')} style={{ width: '100%', background: '#fff', borderRadius: 8, touchAction: 'none' }} />
      <button type="button" className="ghost" onClick={clear}>{t('Effacer la signature', 'Clear signature', 'Borrar firma')}</button>
      <label style={{ display: 'block', marginTop: 12 }}>{t('Photo du colis', 'Photo of the parcel', 'Foto del paquete')}
        <input type="file" accept="image/*" capture="environment" onChange={(e) => void photo(e.target.files?.[0])} style={{ display: 'block' }} />
      </label>
      {photoName && <p className="muted small">✓ {photoName}</p>}
    </details>
  );
}
