import { describe, expect, it } from 'vitest';
import { problem } from '../lib/domain/bounds';

describe('a link the server would refuse', () => {
  it('is named as the server judges it', () => {
    const code = (v: string, host?: string) => problem({ kind: 'https', host }, { v }, 'v', '2027-01-01')?.code ?? null;
    expect([code('http://g.page/x'), code('https://g.page/x'), code('https://example.com', 'clover.com'), code('https://www.clover.com/tip', 'clover.com')]).toEqual(['https', null, 'https', null]);
  });
});
