'use client';

// The courier's optional proof of handoff: a signature drawn with a finger and one photo, shrunk on the phone.
import { useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import type { PLang } from '@/lib/domain/public-i18n';

const MAX_BYTES = 195 * 1024;
const T = (lang: PLang, fr: string, en: string, es: string) => (lang === 'en' ? en : lang === 'es' ? es : fr);

export type PhotoState = 'empty' | 'preparing' | 'ready' | 'failed';

export function ProofCapture({ lang, value, state, onState, disabled }: {
  lang: PLang;
  value: MutableRefObject<{ signature?: string; photo?: string }>;
  state: PhotoState;
  onState: (state: PhotoState) => void;
  disabled: boolean;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const selection = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [photoName, setPhotoName] = useState('');
  const t = (fr: string, en: string, es: string) => T(lang, fr, en, es);

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) * (e.currentTarget.width / r.width), (e.clientY - r.top) * (e.currentTarget.height / r.height)] as const;
  };
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (disabled) return;
    const g = canvas.current!.getContext('2d')!;
    drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId);
    g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(...point(e));
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || disabled) return;
    const g = canvas.current!.getContext('2d')!; g.lineTo(...point(e)); g.stroke();
  }
  function up() {
    if (!drawing.current) return;
    drawing.current = false; value.current.signature = canvas.current!.toDataURL('image/png');
  }
  function clear() {
    const c = canvas.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); delete value.current.signature;
  }
  function withoutPhoto() {
    ++selection.current;
    delete value.current.photo;
    if (fileInput.current) fileInput.current.value = '';
    setPhotoName('');
    onState('empty');
  }
  async function photo(file: File | undefined) {
    if (!file || disabled) return;
    const current = ++selection.current;
    delete value.current.photo;
    setPhotoName('');
    onState('preparing');
    let image: ImageBitmap | undefined;
    try {
      image = await createImageBitmap(file);
      if (current !== selection.current) return;
      const preview = document.createElement('canvas');
      for (const [side, quality] of [[1024, 0.6], [800, 0.5], [640, 0.45], [480, 0.4], [320, 0.35]] as const) {
        const scale = Math.min(1, side / Math.max(image.width, image.height));
        preview.width = Math.max(1, Math.round(image.width * scale));
        preview.height = Math.max(1, Math.round(image.height * scale));
        const context = preview.getContext('2d');
        if (!context) break;
        context.drawImage(image, 0, 0, preview.width, preview.height);
        const url = preview.toDataURL('image/jpeg', quality);
        if (url.startsWith('data:image/jpeg;base64,') && url.length * 0.75 < MAX_BYTES) {
          value.current.photo = url;
          setPhotoName(file.name);
          onState('ready');
          return;
        }
      }
    } catch {
      // Decoding and encoding can fail on the phone. Keep the signature and PIN.
    } finally {
      image?.close();
    }
    if (current === selection.current) {
      if (fileInput.current) fileInput.current.value = '';
      onState('failed');
    }
  }
  return (
    <>
      <details style={{ margin: '12px 0' }}>
        <summary>{t('Signature ou photo (facultatif)', 'Signature or photo (optional)', 'Firma o foto (opcional)')}</summary>
        <p className="muted small">{t('Gardées 30 jours comme preuve de remise. Ne photographiez pas de personne.', 'Kept 30 days as proof of delivery. Do not photograph a person.', 'Se guardan 30 días como prueba de entrega. No fotografíe a ninguna persona.')}</p>
        <canvas ref={canvas} width={600} height={200} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          aria-label={t('Zone de signature', 'Signature area', 'Área de firma')} style={{ width: '100%', background: '#fff', borderRadius: 8, touchAction: 'none' }} />
        <button type="button" className="ghost" disabled={disabled} onClick={clear}>{t('Effacer la signature', 'Clear signature', 'Borrar firma')}</button>
        <label style={{ display: 'block', marginTop: 12 }}>{t('Photo du colis', 'Photo of the parcel', 'Foto del paquete')}
          <input ref={fileInput} type="file" disabled={disabled} accept="image/*" capture="environment" onChange={(e) => void photo(e.target.files?.[0])} style={{ display: 'block', maxWidth: '100%' }} />
        </label>
      </details>
      <div role="status" aria-live="polite" aria-atomic="true">
        {state === 'preparing' && <p className="banner banner-info">{t(
          'Préparation de la photo… Attendez avant de confirmer la remise.',
          'Preparing photo… Wait before confirming delivery.',
          'Preparando la foto… Espere antes de confirmar la entrega.'
        )}</p>}
        {state === 'ready' && <p className="muted small" style={{ overflowWrap: 'anywhere' }}>
          ✓ {t('Photo prête', 'Photo ready', 'Foto lista')} · {photoName}
        </p>}
        {state === 'failed' && <p className="banner banner-warn">{t(
          'Photo inutilisable. Choisissez une autre photo ou continuez sans photo.',
          'Unable to use this photo. Choose another one or continue without a photo.',
          'No se pudo usar la foto. Elija otra o continúe sin foto.'
        )}</p>}
      </div>
      {state !== 'empty' && (
        <button type="button" disabled={disabled} className="ghost" style={{ marginBottom: 12, minHeight: 44 }} onClick={withoutPhoto}>
          {t('Continuer sans photo', 'Continue without a photo', 'Continuar sin foto')}
        </button>
      )}
    </>
  );
}
