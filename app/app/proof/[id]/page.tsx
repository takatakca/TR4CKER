import { Shell } from '@/components/Shell';
import { Card, Empty, Locked, NotAllowed, PageHead, SignIn } from '@/components/ui';
import { tierAtLeast } from '@/lib/app';
import { audit } from '@/lib/core/audit';
import { pick } from '@/lib/core/i18n';
import { pageContext } from '@/lib/core/page';
import { getStore } from '@/lib/core/store';
import { DELIVERIES, type Delivery } from '@/lib/domain/deliveries';
import { getProof } from '@/lib/domain/proof';

export const dynamic = 'force-dynamic';

// VIP: the signature and photo of one delivery. Same checks as GET /api/deliveries/proof; every view is logged.
export default async function ProofPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await pageContext();
  const { lang } = ctx;
  if (!ctx.merchant) return <SignIn lang={lang} />;
  const { id } = await params;
  const allowed = ctx.can('deliveries.proof');
  const vip = tierAtLeast(ctx.tier, 'vip');
  let body;
  if (!vip) body = <Locked lang={lang} need="vip" />;
  else {
    await audit(ctx.merchantId!, { action: 'deliveries.proof', outcome: allowed ? 'allowed' : 'refused', actor: ctx.person ?? ctx.role, role: ctx.role, verified: ctx.roleVerified, method: 'GET', path: `/app/proof/${id}` });
    if (!allowed) body = <NotAllowed lang={lang} role={ctx.role} need={ctx.policy?.min['deliveries.proof'] ?? 'owner'} />;
    else {
      const [proof, doc] = await Promise.all([getProof(ctx.merchantId!, id), getStore().get<Delivery>(DELIVERIES, id)]);
      const label = doc && doc.merchantId === ctx.merchantId ? [doc.data.label, doc.data.customerFirstName].filter(Boolean).join(' · ') : '';
      body = !proof ? (
        <Card title={pick(lang, 'Preuve', 'Proof')} icon="shield"><Empty icon="shield">{pick(lang, 'Aucune preuve pour cette livraison (les preuves sont effacées après 30 jours).', 'No proof for this delivery (proofs are erased after 30 days).')}</Empty></Card>
      ) : (
        <>
          {proof.signature && <Card title={`${pick(lang, 'Signature', 'Signature')} ${label}`} icon="check"><img src={proof.signature} alt={pick(lang, 'Signature à la remise', 'Signature at handoff')} style={{ maxWidth: '100%', background: '#fff', borderRadius: 8 }} /></Card>}
          {proof.photo && <Card title={`${pick(lang, 'Photo', 'Photo')} ${label}`} icon="camera"><img src={proof.photo} alt={pick(lang, 'Photo à la remise', 'Photo at handoff')} style={{ maxWidth: '100%', borderRadius: 8 }} /></Card>}
        </>
      );
    }
  }
  return (
    <Shell ctx={ctx} active="app:deliveries" crumbs={[{ label: pick(lang, 'Historique', 'History'), href: '/app/deliveries' }, { label: pick(lang, 'Preuve', 'Proof') }]}>
      <PageHead title={pick(lang, 'Preuve de remise', 'Proof of handoff')} icon="shield" sub={pick(lang, 'Chaque consultation est inscrite au journal d’activité.', 'Each view is written to the activity log.')} />
      {body}
    </Shell>
  );
}
