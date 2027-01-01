'use client';

// The dispatch station: a store device plugged in with a « dispatch » device key. Deliveries in progress, their
// links, a new delivery, cancelling. It acts as an employee and sees no PIN.
import { CutNotice } from './CutNotice';
import { count } from '@/lib/domain/count';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';

interface Item {
  id: string; label: string; customerFirstName: string | null; address: string | null; status: 'created' | 'picked_up' | 'delivered' | 'cancelled';
  createdAt: string; courierName: string | null; lastPos: { at: string } | null; links: { courier: string | null; track: string | null };
}
const STORE = 'tr4cker-device-key';
const read = () => { try { return localStorage.getItem(STORE) ?? ''; } catch { return ''; } };
const write = (v: string) => { try { if (v) localStorage.setItem(STORE, v); else localStorage.removeItem(STORE); } catch { /* kept for this visit only */ } };

export function DispatchBoard({ lang }: { lang: 'fr' | 'en' }) {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [key, setKey] = useState('');
  const [list, setList] = useState<Item[] | null>(null);
  const [error, setError] = useState('');
  // What the reading says (network, server) is set and cleared by each reading. A refused action is kept apart: the
  // next reading, at most 20 seconds later, must not take it away while the card it was about has gone.
  const [lost, setLost] = useState('');
  const [said, setSaid] = useState('');
  const [readAt, setReadAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState('');
  // A station moved to another key while a reading is on its way must never show what the first key answers.
  // The same key until a delivery is known to be created: a second try after a lost answer does not make a second one.
  const attempt = useRef('');
  const current = useRef(key);
  current.current = key;
  const clock = (iso?: string) => new Date(iso ?? Date.now()).toLocaleTimeString(lang === 'en' ? 'en-CA' : 'fr-CA', { hour: '2-digit', minute: '2-digit' });
  const offline = () => t('Pas de réponse (réseau ou serveur). Rien n’est confirmé.', 'No answer (network or server). Nothing is confirmed.');

  const call = useCallback(async (k: string, url: string, init: RequestInit = {}) => {
    const res = await fetch(url, { ...init, cache: 'no-store', headers: { authorization: `Bearer ${k}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(25_000) }).catch(() => null);
    const j = res ? ((await res.json().catch(() => ({}))) as { error?: string; deliveries?: Item[] }) : {};
    return { res, j };
  }, []);

  const forget = useCallback(() => { write(''); setKey(''); setList(null); setSaid(''); setReadAt(''); setShown(''); setLost(''); }, []);

  const load = useCallback(async (k: string) => {
    const { res, j } = await call(k, '/api/deliveries');
    if (current.current !== k) return;
    if (res?.status === 401) { forget(); return setError(t('Clé inconnue ou révoquée.', 'Unknown or revoked key.')); }
    if (!res?.ok) return setLost(offline());
    setLost(''); setList(j.deliveries ?? []); setReadAt(clock());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call, forget, lang]);

  useEffect(() => { setKey(read()); }, []);
  useEffect(() => {
    if (!key) return;
    void load(key);
    const id = setInterval(() => void load(key), 20_000);
    return () => clearInterval(id);
  }, [key, load]);

  function connect(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = String(new FormData(e.currentTarget).get('key') ?? '').replace(/[\s"'«»“”]/g, '');
    if (!v.startsWith('dk_')) return setError(t('La clé d’appareil commence par dk_.', 'The device key starts with dk_.'));
    write(v); setError(''); setKey(v);
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget; const fd = new FormData(form);
    setBusy(true); setSaid(''); setError('');
    attempt.current ||= crypto.randomUUID();
    const { res, j } = await call(key, '/api/deliveries', { method: 'POST', body: JSON.stringify({ once: attempt.current, ...Object.fromEntries(['label', 'customerFirstName', 'address'].map((n) => [n, String(fd.get(n) ?? '').trim()])) }) });
    setBusy(false);
    if (!res?.ok) return setError(j.error ?? offline());
    attempt.current = ''; form.reset(); setError(''); setSaid(t('Livraison créée : copiez ses liens ci-dessous.', 'Delivery created: copy its links below.'));
    void load(key);
  }

  async function cancel(d: Item) {
    if (busy || !window.confirm(t(`Annuler la livraison ${d.label} ? Les liens cesseront de fonctionner.`, `Cancel delivery ${d.label}? The links will stop working.`))) return;
    setBusy(true); setSaid(''); setError('');
    const { res, j } = await call(key, `/api/deliveries?id=${encodeURIComponent(d.id)}`, { method: 'DELETE' });
    setBusy(false);
    if (res?.ok) { setSaid(t(`Livraison ${d.label} annulée.`, `Delivery ${d.label} cancelled.`)); return void load(key); }
    await load(key);
    setError(j.error ?? offline());
  }

  async function copy(url: string, what: string) {
    setError('');
    try { await navigator.clipboard.writeText(url); setShown(''); setSaid(t(`${what} copié.`, `${what} copied.`)); }
    catch { setShown(url); setSaid(t('Copie impossible : sélectionnez le lien affiché.', 'Could not copy: select the link shown.')); }
  }

  const open = (list ?? []).filter((d) => d.status === 'created' || d.status === 'picked_up').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const delivered = (list ?? []).filter((d) => d.status === 'delivered').length;
  const field = (name: string, label: string, required = false) => <div className="field"><label htmlFor={name}>{label}{required ? ' *' : ''}</label><input id={name} name={name} required={required} autoComplete="off" /></div>;

  return (
    <main style={{ maxWidth: 820, margin: '0 auto', padding: 20, overflowWrap: 'anywhere' }}>
      <h1>{t('Répartition', 'Dispatch')}</h1>
      {!key && error && <p className="banner banner-warn" role="alert">{error}</p>}
      {!key ? (
        <form onSubmit={connect} className="api-form">
          <p className="muted">{t('Collez la clé créée dans Compte → Appareils (type « Poste de répartition »).', 'Paste the key made in Account → Devices (kind “Dispatch station”).')}</p>
          <div className="row"><div className="field"><label htmlFor="key">{t('Clé d’appareil', 'Device key')}</label><input id="key" name="key" type="password" autoComplete="off" required /></div><button type="submit">{t('Brancher', 'Connect')}</button></div>
        </form>
      ) : (
        <>
          <CutNotice lang={lang} rules={{ label: { max: 40 }, customerFirstName: { max: 30 }, address: { max: 200 } }}><form onSubmit={create} className="api-form card" style={{ padding: 16, marginBottom: 16 }}>
            <h2 style={{ marginTop: 0 }}>{t('Nouvelle livraison', 'New delivery')}</h2>
            <div className="row">{field('label', t('Numéro de commande', 'Order number'), true)}{field('customerFirstName', t('Prénom du client', 'Customer first name'))}{field('address', t('Adresse', 'Address'))}<button type="submit" disabled={busy}>{busy ? '…' : t('Créer', 'Create')}</button></div>
          </form></CutNotice>
          {/* The buttons are on the cards, far down a long list: what they answer stays on screen. */}
          {(lost || error || said || shown) && (
            <div style={{ position: 'sticky', top: 0, zIndex: 5, background: 'var(--navy, #050c1e)', paddingBlock: 4 }}>
              {error && <p className="banner banner-warn" style={{ margin: 0 }} role="alert">{error}</p>}
              {lost && <p className="banner banner-warn" style={{ margin: 0 }} role="alert">{lost}{key && readAt ? t(` Affiché tel que lu à ${readAt}.`, ` Shown as read at ${readAt}.`) : ''}</p>}
              {said && <p className="banner banner-info" role="status" style={{ margin: 0 }}>{said}</p>}
              {shown && <p className="card" style={{ padding: 12, margin: '4px 0 0', userSelect: 'all' }}>{shown}</p>}
            </div>
          )}
          <h2>{t('En cours', 'In progress')} ({count(lang, open.length)})</h2>
          <p className="muted small">{t(`Livrées depuis 24 h : ${count(lang, delivered)}. Lu à ${readAt || '…'}, relu toutes les 20 secondes.`, `Delivered in the last 24 h: ${count(lang, delivered)}. Read at ${readAt || '…'}, read again every 20 seconds.`)}</p>
          {list === null ? <p className="muted">{t('Chargement…', 'Loading…')}</p> : open.length === 0 ? <p className="muted">{t('Aucune livraison en cours.', 'No delivery in progress.')}</p> : open.map((d) => (
            <article key={d.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
              <p style={{ fontSize: 22, margin: 0 }}><strong>{d.label}</strong> {d.customerFirstName}</p>
              {d.address && <p style={{ margin: '4px 0' }}>{d.address}</p>}
              <p className="muted" style={{ margin: '4px 0' }}>{d.status === 'created' ? t('À ramasser', 'To pick up') : t('En route', 'On the way')} · {clock(d.createdAt)}{d.courierName ? ` · ${d.courierName}` : ''}{d.lastPos ? t(` · position de ${clock(d.lastPos.at)}`, ` · position at ${clock(d.lastPos.at)}`) : ''}</p>
              <div className="row">
                {d.links.courier && <button type="button" onClick={() => copy(d.links.courier!, t('Lien livreur', 'Courier link'))}>{t('Copier le lien livreur', 'Copy courier link')}</button>}
                {d.links.track && <button type="button" className="ghost" onClick={() => copy(d.links.track!, t('Lien client', 'Customer link'))}>{t('Copier le lien client', 'Copy customer link')}</button>}
                <button type="button" className="ghost" disabled={busy} onClick={() => cancel(d)}>{t('Annuler', 'Cancel')}</button>
              </div>
            </article>
          ))}
          <button type="button" className="ghost" onClick={() => { forget(); setError(''); }}>{t('Débrancher cet appareil', 'Disconnect this device')}</button>
        </>
      )}
    </main>
  );
}
