import { readPicture, type Picture } from '$lib/editor/importer';
import { newId } from '$lib/core/ids';

export const SEQUENCE_ACCEPT = '.png,.jpg,.jpeg,image/png,image/jpeg';
export const SEQUENCE_LIMITS = { files: 120, bytes: 64 * 1024 * 1024, pixels: 24_000_000, totalPixels: 32_000_000 };
export interface SequenceImage extends Picture { id: string; name: string; bytes: number }

const names = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
export function numericalOrder<T extends { name: string }>(files: readonly T[]): T[] {
  return files.map((value, index) => ({ value, index }))
    .sort((a, b) => names.compare(a.value.name, b.value.name) || a.index - b.index).map((item) => item.value);
}

// inspect headers before decoding; a tiny compressed file can otherwise allocate a huge bitmap
export function imageHeader(bytes: Uint8Array): { mime: 'image/png' | 'image/jpeg'; width: number; height: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length >= 24 && [137,80,78,71,13,10,26,10].every((n, i) => bytes[i] === n) &&
      String.fromCharCode(...bytes.subarray(12, 16)) === 'IHDR') {
    return { mime: 'image/png', width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 4 <= bytes.length) {
      if (bytes[at++] !== 0xff) break;
      while (bytes[at] === 0xff) at++;
      const marker = bytes[at++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (at + 2 > bytes.length) break;
      const length = view.getUint16(at);
      if (length < 2 || at + length > bytes.length) break;
      if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker) && length >= 8) {
        return { mime: 'image/jpeg', height: view.getUint16(at + 3), width: view.getUint16(at + 5) };
      }
      at += length;
    }
  }
  throw new Error('Choose PNG or JPEG images. HEIC, GIF and other formats are not supported for sequences.');
}

function aborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Image import cancelled', 'AbortError');
}

export async function prepareSequence(files: readonly File[], options: {
  signal?: AbortSignal; onprogress?: (done: number, total: number) => void;
} = {}): Promise<{ images: SequenceImage[]; errors: string[] }> {
  if (files.length > SEQUENCE_LIMITS.files) throw new Error('Choose at most 120 images per batch.');
  if (files.reduce((n, file) => n + file.size, 0) > SEQUENCE_LIMITS.bytes) throw new Error('Choose a batch smaller than 64 MiB.');
  const images: SequenceImage[] = [], errors: string[] = [];
  const ordered = numericalOrder(files);
  let pixels = 0;
  for (const [index, file] of ordered.entries()) {
    aborted(options.signal);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const header = imageHeader(bytes);
      if (header.width <= 0 || header.height <= 0 || header.width * header.height > SEQUENCE_LIMITS.pixels) {
        throw new Error('Image must be between 1 pixel and 24 megapixels. Export a smaller copy to import it.');
      }
      // original bytes and MIME are retained; decoding only discovers the browser's oriented size
      if (pixels + header.width * header.height > SEQUENCE_LIMITS.totalPixels) throw new Error('The batch exceeds the 32-megapixel decoded budget. Use fewer or smaller images.');
      const picture = await readPicture(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: header.mime }));
      aborted(options.signal);
      pixels += header.width * header.height;
      images.push({ ...picture, id: newId(), name: file.name, bytes: bytes.length });
    } catch (error) {
      if (options.signal?.aborted) throw new DOMException('Image import cancelled', 'AbortError');
      errors.push(`${file.name}: ${error instanceof Error ? error.message : 'Image could not be decoded.'}`);
    }
    options.onprogress?.(index + 1, ordered.length);
    // give Safari a chance to paint progress and process Cancel between images
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  aborted(options.signal);
  return { images, errors };
}
