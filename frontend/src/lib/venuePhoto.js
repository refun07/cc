export const VENUE_PHOTO_ACCEPT = 'image/*,.heic,.heif';
const MAX_INPUT = 24 * 1024 * 1024;
const MAX_OUTPUT = 900 * 1024;

export function checkVenuePhoto(file) {
  if (!file?.size) throw new Error('Choose a photo first.');
  if (file.size > MAX_INPUT) throw new Error('Choose a photo smaller than 24 MB.');
  const extension = file.name?.split('.').pop().toLowerCase();
  const heic = /^image\/hei[cf](?:-sequence)?$/.test(file.type) || ['heic', 'heif'].includes(extension);
  if (!heic && !/^image\/(jpeg|png|webp|gif|bmp|x-ms-bmp|avif)$/.test(file.type) && !((!file.type || file.type === 'application/octet-stream') && ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif', 'bmp', 'avif'].includes(extension))) {
    throw new Error('Choose a JPG, PNG, WebP or HEIC photo.');
  }
  return heic;
}

export async function prepareVenuePhoto(file) {
  const heic = checkVenuePhoto(file);
  if (heic) {
    try {
      const { heicTo } = await import('heic-to/csp');
      file = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.94 });
    } catch { throw new Error('Could not read this photo. Export it as JPG or PNG and try again.'); }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('Could not read this photo. Export it as JPG or PNG and try again.'));
      image.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('This photo is empty or damaged.');
    const canvas = document.createElement('canvas');
    let scale = Math.min(1, 2400 / Math.max(image.naturalWidth, image.naturalHeight));
    for (let attempt = 0; attempt < 5; attempt++, scale *= 0.8) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not prepare this photo. Please try again.');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.9, 0.8, 0.7]) {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob?.size && blob.size <= MAX_OUTPUT) return new File([blob], 'venue-photo.jpg', { type: 'image/jpeg' });
      }
    }
    throw new Error('Could not prepare this photo. Please try again.');
  } finally { URL.revokeObjectURL(url); }
}

export function venuePhotoError(error) {
  if (error.response?.status === 413) return 'This photo is too large. Choose a smaller photo and try again.';
  const validation = error.response?.data?.errors?.file?.[0];
  return validation || error.response?.data?.message || error.message || 'Upload failed. Please try again.';
}
