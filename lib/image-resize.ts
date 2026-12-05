import type { DiagnosisImageStats } from '@/types/krishi';

export interface ResizeImageOptions {
  maxDimension?: number;
  quality?: number;
}

export interface ResizedImagePayload {
  dataUrl: string;
  mimeType: 'image/jpeg';
  stats: DiagnosisImageStats;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

async function decodeImageSource(
  blob: Blob
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement decoding
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode selected image file.'));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode resized image.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read resized image blob.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Resizes and JPEG-compresses any uploaded/captured crop image in the browser
 * before sending to Gemini or storing in DB/localStorage, reducing upload size
 * and vision token consumption.
 */
export async function resizeImageForDiagnosis(
  source: File | Blob | string,
  options: ResizeImageOptions = {}
): Promise<ResizedImagePayload> {
  const maxDimension = options.maxDimension ?? 640;
  const quality = options.quality ?? 0.8;

  let blob: Blob;
  if (typeof source === 'string') {
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error('Could not load the selected image.');
    }
    blob = await response.blob();
  } else {
    blob = source;
  }

  if (blob.type && !blob.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const originalBytes = blob.size;
  const decoded = await decodeImageSource(blob);

  try {
    const originalWidth = Math.max(1, decoded.width);
    const originalHeight = Math.max(1, decoded.height);
    const scale = Math.min(1, maxDimension / Math.max(originalWidth, originalHeight));
    const resizedWidth = Math.max(1, Math.round(originalWidth * scale));
    const resizedHeight = Math.max(1, Math.round(originalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = resizedWidth;
    canvas.height = resizedHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image resizing.');
    }

    // Fill white background so PNG/WebP transparency does not become black in JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, resizedWidth, resizedHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    decoded.draw(ctx, resizedWidth, resizedHeight);

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Canvas JPEG compression failed.'));
        },
        'image/jpeg',
        quality
      );
    });

    const dataUrl = await blobToDataUrl(jpegBlob);

    return {
      dataUrl,
      mimeType: 'image/jpeg',
      stats: {
        originalWidth,
        originalHeight,
        originalBytes,
        resizedWidth,
        resizedHeight,
        resizedBytes: jpegBlob.size,
      },
    };
  } finally {
    decoded.cleanup();
  }
}
