const FILLER = [/\s+for\s+all\s+stores?\b/i, /\bcheck\s?list\b/gi, /\bCL\b/g];
const EDGES = /^[\s\-·,:]+|[\s\-·,:]+$/g;
const CADENCE_ONLY = /^(daily|weekly|monthly|quarterly|yearly)?$/i;

const sameText = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

const withoutStore = (name: string, storeName?: string): string => {
  if (!storeName) return name;
  const bracketed = name.replace(/\s*\(([^)]*)\)/g, (whole, inside: string) => (sameText(inside.trim(), storeName) ? '' : whole));
  const start = bracketed.length - storeName.length;
  return start > 0 && /\s/.test(bracketed[start - 1]) && sameText(bracketed.slice(start), storeName) ? bracketed.slice(0, start) : bracketed;
};

/**
 * A checklist's name for a phone tile, without what the tile already says: "Store Opening Checklist for all Store" is
 * "Store Opening". The store goes too where the tile shows it. The full name comes back if nothing telling would be left.
 */
export const shortName = (name: string, storeName?: string): string => {
  const trimmed = FILLER.reduce((text, filler) => text.replace(filler, ' '), withoutStore(name.trim(), storeName))
    .replace(/\(\s*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(EDGES, '')
    .replace(/^(for|of)\s+/i, '');
  return CADENCE_ONLY.test(trimmed) ? name : trimmed;
};
