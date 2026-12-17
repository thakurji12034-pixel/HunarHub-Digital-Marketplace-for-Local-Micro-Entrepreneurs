/**
 * Compress an uploaded image File on the client using HTML5 canvas so that
 * it stays well under the backend's 500 KB MongoDB binary limit.
 */
export async function compressImageFile(file, maxBytes = 460000) {
  if (!file) throw new Error('No file selected');
  if (file.type === 'image/svg+xml' && file.size <= maxBytes) {
    return file;
  }
  if (file.size <= maxBytes && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const maxDim = 900;
  let { width, height } = bitmap;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);

  let quality = 0.82;
  let blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  while (blob && blob.size > maxBytes && quality > 0.3) {
    quality -= 0.15;
    blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  }
  if (!blob || blob.size > 500000) {
    throw new Error('Image is still larger than 500 KB after compression. Choose a smaller photo.');
  }
  return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
}
