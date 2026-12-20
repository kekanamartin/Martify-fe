/**
 * Shrinks a photo from the phone camera to a JPEG small enough for the API (about 700 KB), in the browser.
 * Resolves to the base64 text (no "data:" prefix).
 */
export async function photoToBase64(file, maxChars = 900_000) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('That file is not a picture we can read. Please take the photo again.'));
      i.src = url;
    });
    let side = 1280;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const scale = Math.min(1, side / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.72).split(',')[1];
      if (data.length <= maxChars) return data;
      side = Math.round(side * 0.75);
    }
    throw new Error('The photo is too large. Please take it again.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
