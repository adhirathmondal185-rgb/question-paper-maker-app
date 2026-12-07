/**
 * Client-side image compressor to prevent payload-too-large errors and speed up mobile uploads
 * Resizes high-res phone camera photos (typically 4000x3000, 10MB+) down to max 1600px,
 * resulting in ~200KB-400KB crisp images perfect for Gemini handwriting and OCR recognition.
 */
export async function compressImageForOcr(
  fileOrBase64: File | string,
  maxDimension: number = 1600,
  quality: number = 0.85
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve) => {
    const img = new Image();

    const processImage = () => {
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      if (!width || !height) {
        // Fallback if dimensions can't be read
        resolve({
          base64: typeof fileOrBase64 === 'string' ? fileOrBase64 : '',
          mimeType: 'image/jpeg',
        });
        return;
      }

      // Calculate scaled dimensions while preserving aspect ratio
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          base64: typeof fileOrBase64 === 'string' ? fileOrBase64 : '',
          mimeType: 'image/jpeg',
        });
        return;
      }

      // Fill white background (helpful for transparent PNGs)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Draw and compress image
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
      resolve({
        base64: compressedDataUrl,
        mimeType: 'image/jpeg',
      });
    };

    img.onload = processImage;
    img.onerror = () => {
      resolve({
        base64: typeof fileOrBase64 === 'string' ? fileOrBase64 : '',
        mimeType: 'image/jpeg',
      });
    };

    if (typeof fileOrBase64 === 'string') {
      img.src = fileOrBase64;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.onerror = () => {
        resolve({ base64: '', mimeType: 'image/jpeg' });
      };
      reader.readAsDataURL(fileOrBase64);
    }
  });
}
