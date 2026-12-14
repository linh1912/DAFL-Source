export const IMAGE_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">' +
      '<rect width="800" height="800" fill="#FAF1F4"/>' +
      '<g fill="none" stroke="#D5A6B4" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="330" y="185" width="140" height="70" rx="16"/>' +
      '<rect x="290" y="255" width="220" height="345" rx="34"/>' +
      '<circle cx="400" cy="428" r="46"/>' +
      '</g></svg>'
  );

/**
 * Nâng độ phân giải hiển thị cho ảnh CDN (Unsplash) đang có w<=800 mà không
 * làm thay đổi URL nội bộ (/uploads/..., /images/..., data:).
 */
export function enhanceImageUrl(url?: string | null): string {
  const raw = (url ?? '').trim();
  if (!raw) return IMAGE_PLACEHOLDER;
  if (raw.startsWith('data:') || raw.startsWith('/uploads/') || raw.startsWith('/images/')) {
    return raw;
  }
  if (raw.includes('images.unsplash.com/')) {
    try {
      const parsed = new URL(raw);
      const currentW = Number(parsed.searchParams.get('w') || '0');
      if (!currentW || currentW < 1000) {
        parsed.searchParams.set('w', '1000');
      }
      if (!parsed.searchParams.has('auto')) parsed.searchParams.set('auto', 'format');
      if (!parsed.searchParams.has('fit')) parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('q', '85');
      return parsed.toString();
    } catch {
      return raw;
    }
  }
  return raw;
}

export function resolveGalleryImages(imageUrl: string, images?: string[]): string[] {
  const list = [imageUrl, ...(images ?? [])]
    .filter((u): u is string => Boolean(u))
    .map(u => enhanceImageUrl(u));
  return list.filter((u, i) => list.indexOf(u) === i);
}
