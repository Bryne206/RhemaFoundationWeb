// ================= SHRINK IMAGES BEFORE UPLOAD =================
// Phone photos are often 3–6 MB. Resize to at most 1600px on the long side
// and re-encode as WebP so the public site loads them quickly.
// Falls back to the original file if anything goes wrong.

async function compressImage(file, maxSize = 1600, quality = 0.8) {

  if (!file || !file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    bitmap.close && bitmap.close();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob || blob.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, '') + '.webp';
    return new File([blob], name, { type: 'image/webp' });
  } catch (err) {
    console.warn('Image compression skipped:', err);
    return file;
  }
}

window.compressImage = compressImage;
