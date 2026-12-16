export function normalizeText(text) {
  const normalized = text.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 60_000);
  // Some exports include two identical copies of the entire text layer.
  const middle = Math.floor(normalized.length / 2);
  if (middle >= 80 && normalized[middle] === '\n' && normalized.slice(0, middle) === normalized.slice(middle + 1)) {
    return normalized.slice(0, middle);
  }
  return normalized;
}

export function textQuality(text) {
  const tokens = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  const words = tokens.length;
  const broken = (text.match(/[\uFFFD\u0000-\u0008\uE000-\uF8FF]/g) ?? []).length;
  const singles = tokens.filter(token => token.length === 1).length;
  const merged = tokens.filter(token => token.length > 55).join('').length;
  const damaged = broken > Math.max(2, text.length * 0.03)
    || (words >= 12 && singles > words * 0.65)
    || merged > text.length * 0.5;
  return { words, chars: text.length, damaged, weak: words < 12 || damaged };
}
