import { describe, expect, it } from 'vitest';
import { getSettings, saveSettings, saveTipLink } from '../lib/domain/deliveries';

describe('online tip link', () => {
  it('accepts only https on clover.com, and each link is changed alone', async () => {
    for (const bad of ['http://link.clover.com/x', 'https://clover.com.evil.test/x', 'https://notclover.com', 'https://a:b@clover.com/x', 'tip']) expect((await saveTipLink('TIP1', bad)).ok).toBe(false);
    expect((await saveTipLink('TIP1', 'https://link.clover.com/urlshortener/abc')).ok).toBe(true);
    await saveSettings('TIP1', 'https://g.page/r/x/review');
    expect(await getSettings('TIP1')).toEqual({ googleReviewUrl: 'https://g.page/r/x/review', tipUrl: 'https://link.clover.com/urlshortener/abc' });
    await saveTipLink('TIP1', null);
    expect((await getSettings('TIP1')).googleReviewUrl).toBe('https://g.page/r/x/review');
  });
});
