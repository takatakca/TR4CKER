import type { Metadata } from 'next';
import { DispatchBoard } from '@/components/DispatchBoard';
import { pageContext } from '@/lib/core/page';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'TR4CKER — Répartition / Dispatch', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function DispatchPage() {
  return <DispatchBoard lang={(await pageContext()).lang} />;
}
