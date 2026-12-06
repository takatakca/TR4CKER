'use client';

// The courier's page: pickup, live location and recipient PIN-verified handoff.
import { useEffect, useRef, useState } from 'react';

export function Courier({ token, label, initial, address, requiresPin = false }: { token: string; label: string; initial: string; address: string | null; requiresPin?: boolean }) {
  const [status, setStatus] = useState(initial);
  const [msg, setMsg] = useState('');
  const [pin, setPin] = useState('');
  const last = useRef(0);
  async function send(action: string, extra: Record<string, string | number> = {}) {
    const res = await fetch('/api/track/courier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, action, ...extra }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) { if (j.status) setStatus(j.status); setMsg(''); setPin(''); } else setMsg(j.error ?? 'Réseau / Network');
  }
  useEffect(() => {
    if (status !== 'picked_up' || !('geolocation' in navigator)) return;
    const id = navigator.geolocation.watchPosition((p) => {
      if (Date.now() - last.current < 20_000) return;
      last.current = Date.now();
      void send('position', { lat: p.coords.latitude, lng: p.coords.longitude });
    }, () => setMsg('Position non partagée / Location not shared'), { enableHighAccuracy: true, maximumAge: 15_000 });
    return () => navigator.geolocation.clearWatch(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
  return (
    <main>
      <h1>{label}</h1>
      {address && <p style={{ fontSize: 20 }}>{address} · <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">Maps</a></p>}
      <p className="muted">{status === 'created' ? 'À ramasser / To pick up' : status === 'picked_up' ? 'En route — position partagée / On the way — location shared' : status === 'delivered' ? 'Livrée / Delivered' : 'Annulée / Cancelled'}</p>
      {status === 'created' && <button style={{ width: '100%', minHeight: 72, fontSize: 24 }} onClick={() => send('picked_up')}>Ramassée / Picked up</button>}
      {status === 'picked_up' && (
        <>
          {requiresPin && <label style={{ display: 'block', margin: '16px 0' }}>Code client / Recipient PIN
            <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" style={{ display: 'block', width: '100%', minHeight: 56, fontSize: 28, letterSpacing: 8 }} />
          </label>}
          <button style={{ width: '100%', minHeight: 72, fontSize: 24 }} disabled={requiresPin && pin.length !== 6} onClick={() => send('delivered', requiresPin ? { pin } : {})}>Livrée / Delivered</button>
        </>
      )}
      {msg && <p className="banner banner-warn">{msg}</p>}
    </main>
  );
}
