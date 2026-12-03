// Smaller copy of a photo for small tiles. Only Unsplash links can be resized this way;
// photos uploaded from the admin panel are returned unchanged.
export function thumb(url: string, width = 520): string {
  if (!url.includes('images.unsplash.com')) return url;
  return url.replace(/([?&])w=\d+/, `$1w=${width}`).replace(/([?&])q=\d+/, '$1q=70');
}
