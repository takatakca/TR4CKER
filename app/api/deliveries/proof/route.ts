import { spoken } from '@/lib/domain/spoken';
import { isCtx, requireMerchant } from '@/lib/core/guard';
import { fail, ok } from '@/lib/core/http';
import { getProof } from '@/lib/domain/proof';

export const dynamic = 'force-dynamic';

// VIP: GET ?id= → the signature and photo of one delivery. Every read is written to the activity log.
export const GET = spoken(async (req: Request) => {
  const c = await requireMerchant(req, 'vip', { action: 'deliveries.proof', audit: 'always' });
  if (!isCtx(c)) return c;
  const proof = await getProof(c.merchantId, new URL(req.url).searchParams.get('id') ?? '');
  return proof ? ok({ proof }) : fail('No proof for this delivery.', 404);
});
