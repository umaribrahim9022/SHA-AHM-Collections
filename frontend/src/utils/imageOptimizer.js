const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image file.'));
    img.src = src;
  });

/**
 * Resize and compress an uploaded image client-side into a lightweight WebP/JPEG data URL.
 * Keeps uploads ~100-250 KB so they stay well below Vercel's 4.5 MB proxy cap and upload rapidly.
 */
export const compressImageToDataUrl = async (
  file,
  { maxDimension = 1400, quality = 0.82 } = {}
) => {
  if (!file) throw new Error('No file provided.');

  // Already tiny WebP or GIF — skip re-encoding
  if (
    file.size < 180 * 1024 &&
    (file.type === 'image/webp' || file.type === 'image/gif')
  ) {
    return readFileAsDataUrl(file);
  }

  let objectUrl = null;
  try {
    let source;
    let width;
    let height;
    let closeBitmap = null;

    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
      closeBitmap = () => bitmap.close?.();
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await loadImageElement(objectUrl);
      source = img;
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;
    }

    const largest = Math.max(width, height);
    const scale = largest > maxDimension ? maxDimension / largest : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      closeBitmap?.();
      return readFileAsDataUrl(file);
    }
    ctx.drawImage(source, 0, 0, targetW, targetH);
    closeBitmap?.();

    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    // If somehow still huge (> 2.5 MB base64), compress harder
    if (dataUrl.length > 2.5 * 1024 * 1024) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.68);
    }

    return dataUrl;
  } catch {
    return readFileAsDataUrl(file);
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
};

/**
 * Rewrite Cloudinary / Unsplash URLs to serve fast, properly sized WebP/AVIF thumbnails.
 */
export const optimizeImageUrl = (url, width = 500) => {
  if (!url || typeof url !== 'string') return url;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('/')) {
    return trimmed;
  }

  // Cloudinary CDN transformation
  if (trimmed.includes('res.cloudinary.com') && trimmed.includes('/image/upload/')) {
    const [prefix, rest] = trimmed.split('/image/upload/');
    if (!rest) return trimmed;
    const firstSegment = rest.split('/')[0] || '';
    if (firstSegment.includes('w_') || firstSegment.includes('f_auto')) {
      return trimmed;
    }
    return `${prefix}/image/upload/f_auto,q_auto,w_${width},c_limit/${rest}`;
  }

  // Unsplash image sizing
  if (trimmed.includes('images.unsplash.com')) {
    try {
      const parsed = new URL(trimmed);
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('q', '75');
      parsed.searchParams.set('auto', 'format');
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }

  return trimmed;
};

