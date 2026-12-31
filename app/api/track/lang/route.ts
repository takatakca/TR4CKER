import { NextResponse, type NextRequest } from 'next/server';
import { LANG_COOKIE, PLANGS, safeBack, type PLang } from '@/lib/domain/public-i18n';

export const dynamic = 'force-dynamic';

// ?lang=fr|en|es&back=/t/<token> or /c/<token> → remembered for a year, back to the same private page.
// A relative Location stays on the visitor's host (never trust Host / X-Forwarded-Host); any other "back" goes nowhere.
export async function GET(req: NextRequest) {
  const want = req.nextUrl.searchParams.get('lang');
  const back = safeBack(req.nextUrl.searchParams.get('back'));
  // A person can land here with a broken address: a readable page, nothing of the address echoed.
  if (!back) return new NextResponse('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>TR4CKER</title><body style="font:18px system-ui;padding:24px"><p lang="fr">Page inconnue. Rouvrez le lien reçu du restaurant.</p><p lang="en">Unknown page. Open the link from the restaurant again.</p><p lang="es">Página desconocida. Abra de nuevo el enlace del restaurante.</p>', { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  const res = new NextResponse(null, { status: 303, headers: { Location: back, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  // An unknown language keeps the visitor's own choice.
  if (PLANGS.includes(want as PLang)) res.headers.append('Set-Cookie', `${LANG_COOKIE}=${want}; Path=/; SameSite=Lax; Max-Age=31536000`);
  return res;
}
