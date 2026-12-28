export function searchKey(text: string) {
  return String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replaceAll('đ', 'd').trim().replace(/\s+/g, ' ');
}
