import { NextResponse, type NextRequest } from 'next/server';
import { LANG_COOKIE, PLANGS, safeBack, type PLang } from '@/lib/domain/public-i18n';

export const dynamic = 'force-dynamic';

// ?lang=fr|en|es&back=/t/<token> or /c/<token> → remembered for a year, back to the same private page.
// A relative Location stays on the visitor's host (never trust Host / X-Forwarded-Host); any other "back" goes nowhere.
export async function GET(req: NextRequest) {
  const want = req.nextUrl.searchParams.get('lang');
  const lang: PLang = PLANGS.includes(want as PLang) ? (want as PLang) : 'fr';
  const back = safeBack(req.nextUrl.searchParams.get('back'));
  if (!back) return NextResponse.json({ ok: false, error: 'Unknown page.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  const res = new NextResponse(null, { status: 303, headers: { Location: back, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  res.headers.append('Set-Cookie', `${LANG_COOKIE}=${lang}; Path=/; SameSite=Lax; Max-Age=31536000`);
  return res;
}
