const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Converts question HTML (from the web editor) to readable plain text. */
export function plainText(value?: string | null) {
  if (!value) return '';
  if (!/[<&]/.test(value)) return value.trim();
  return value
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\s*li[^>]*>/gi, '\n• ')
    .replace(/<\s*\/\s*(p|div|li|h[1-6]|tr|ul|ol)\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, code: string) => {
      if (code[0] === '#') {
        const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
      }
      return entities[code.toLowerCase()] ?? match;
    })
    .replace(/[​-‍﻿]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** One-line preview for lists. */
export function previewText(value?: string | null) {
  return plainText(value).replace(/\s+/g, ' ').trim();
}

/** Stores mobile plain text in the same HTML format the web editor uses. */
export function toQuestionHtml(text: string) {
  const escaped = text.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const paragraphs = escaped.split(/\n{2,}/).map(part => part.replace(/\n/g, '<br>'));
  return paragraphs.length > 1 || /\n/.test(text.trim()) ? paragraphs.map(part => `<p>${part}</p>`).join('') : escaped;
}
