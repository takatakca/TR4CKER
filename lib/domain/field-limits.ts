// What a field keeps of what was typed, said in one place for the server that cuts and the screen that announces it.
export interface Rule { max: number; how?: 'refused' | 'person' }

/** null when all of it is kept; otherwise what will be kept, and by how much it is too long. */
export function keptAs(rule: Rule, value: string): { kept: string; over: number } | null {
  const typed = value.trim();
  if (rule.how === 'person') {
    const kept = cleanName(typed) ?? '';
    return kept === typed.normalize('NFC').replace(/\s+/g, ' ') ? null : { kept, over: Math.max(0, typed.length - rule.max) };
  }
  const over = typed.length - rule.max;
  return over > 0 ? { kept: typed.slice(0, rule.max).trim(), over } : null;
}

/** A courier's first name: letters only, 30 at most. */
export const cleanName = (v: unknown) => String(v ?? '').normalize('NFC').replace(/[^\p{L}\p{M} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30) || null;
