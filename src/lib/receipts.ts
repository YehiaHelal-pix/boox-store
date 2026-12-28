import { del, put } from '@vercel/blob';
import sharp from 'sharp';

const MAX_RECEIPT_SIZE = 10 * 1024 * 1024;
/**
 * Decode ceiling against decompression bombs: a 10 MB file can otherwise
 * expand to hundreds of megapixels. 50 MP still admits a full-resolution
 * 48 MP phone photo of a paper receipt; screenshots are far below it.
 */
const MAX_INPUT_PIXELS = 50_000_000;
/** Longest stored edge. 2400 px keeps receipt text legible when zoomed. */
const MAX_IMAGE_EDGE = 2400;

export type ReceiptContentType = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';

export interface PreparedReceipt {
  body: Buffer;
  contentType: 'image/webp' | 'application/pdf';
  extension: 'webp' | 'pdf';
}

const INVALID_RECEIPT = 'Receipt must be a valid JPEG, PNG, WebP, or PDF file.';

/**
 * Identify a receipt from its magic bytes alone, never from the
 * client-claimed MIME type or filename. Returns null for anything else.
 */
export function detectReceiptContentType(bytes: Uint8Array): ReceiptContentType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-') return 'application/pdf';
  return null;
}

/**
 * Validate and sanitise receipt bytes before anything is persisted.
 *
 * The detected type must match the claimed MIME type exactly — a mismatch
 * means the upload is mislabelled (accidentally or deliberately) and is
 * rejected rather than silently reinterpreted.
 *
 * Images are fully decoded and re-encoded as WebP. Re-encoding is the
 * sanitiser: EXIF (including GPS), XMP, ICC profiles, embedded thumbnails
 * and any payload appended after the image data do not survive it, because
 * sharp writes no metadata unless explicitly asked to. Orientation from
 * EXIF is applied to the pixels first, so phone photos stay upright after
 * the tag itself is stripped.
 *
 * PDFs are stored byte-for-byte after the magic check plus an anchored
 * %%EOF trailer check. Re-encoding a PDF would need a renderer/parser
 * (none is bundled),
 * would flatten multi-page evidence and could invalidate embedded
 * signatures; the file instead stays in the private blob store, is never
 * rendered inline by this app, and is only fetched by the owner. The
 * residual risk is a malicious PDF opened by the owner — accepted
 * deliberately, mitigated by private storage and no inline rendering.
 */
export async function preparePaymentReceipt(file: File): Promise<PreparedReceipt> {
  if (file.size < 1 || file.size > MAX_RECEIPT_SIZE) throw new Error('Receipt must be no larger than 10 MB.');
  const input = Buffer.from(await file.arrayBuffer());
  if (input.length < 1 || input.length > MAX_RECEIPT_SIZE) throw new Error('Receipt must be no larger than 10 MB.');
  const detected = detectReceiptContentType(input);
  const claimed = file.type.trim().toLowerCase();
  if (!detected || detected !== claimed) throw new Error(INVALID_RECEIPT);

  if (detected === 'application/pdf') {
    // Anchor %%EOF at the very end of the file, allowing only trailing PDF
    // whitespace (NUL, tab, LF, FF, CR, space) after it. An %%EOF earlier
    // in the file with anything appended after it — a polyglot payload, a
    // second document, junk — is rejected, as are truncated files with no
    // trailer at all.
    let end = input.length;
    while (end > 0 && [0x00, 0x09, 0x0a, 0x0c, 0x0d, 0x20].includes(input[end - 1])) end -= 1;
    if (end < 5 || input.subarray(end - 5, end).toString('latin1') !== '%%EOF') {
      throw new Error(INVALID_RECEIPT);
    }
    return { body: input, contentType: 'application/pdf', extension: 'pdf' };
  }

  const sharpOptions = { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' as const, animated: false };
  let body: Buffer;
  try {
    // Second, independent confirmation: the decoder must agree with the
    // magic bytes about what this file is.
    const metadata = await sharp(input, sharpOptions).metadata();
    const expectedFormat = detected === 'image/jpeg' ? 'jpeg' : detected === 'image/png' ? 'png' : 'webp';
    if (metadata.format !== expectedFormat || !metadata.width || !metadata.height) throw new Error(INVALID_RECEIPT);

    body = await sharp(input, sharpOptions)
      .rotate() // apply EXIF orientation to pixels before the tag is stripped
      .flatten({ background: '#ffffff' }) // transparent screenshots read as paper-white
      .resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: 'inside', withoutEnlargement: true })
      // No withMetadata()/withExif() call: output carries no EXIF, GPS,
      // XMP or ICC data. Quality 92 + smart subsampling keeps small
      // receipt text crisp.
      .webp({ quality: 92, smartSubsample: true })
      .toBuffer();
  } catch (error) {
    if (error instanceof Error && error.message === INVALID_RECEIPT) throw error;
    // Corrupt/truncated/oversized-pixel image: one generic rejection, no
    // decoder internals leaked to the client.
    throw new Error(INVALID_RECEIPT);
  }
  if (body.length < 1 || body.length > MAX_RECEIPT_SIZE) throw new Error(INVALID_RECEIPT);
  return { body, contentType: 'image/webp', extension: 'webp' };
}

function blobToken(): string {
  const token = process.env.BLOB_V2_READ_WRITE_TOKEN;
  if (!token) throw new Error('Receipt storage is not configured.');
  return token;
}

/**
 * Pre-generate the blob pathname for a receipt. Generating it before the
 * upload (instead of inline in put()) means the caller knows the pathname
 * even if put() throws ambiguously — blob written, response lost — and can
 * still delete the orphan by pathname.
 */
export function generateReceiptPathname(
  orderNumber: string,
  extension: PreparedReceipt['extension'],
): string {
  if (!/^BX-\d{4}$/.test(orderNumber)) throw new Error('Invalid order number.');
  return `receipts/${orderNumber}/${crypto.randomUUID()}.${extension}`;
}

/**
 * Store transfer evidence privately; persist only the returned metadata URL
 * in Neon. `onPathname`, when given, is called with the pre-generated
 * pathname immediately before the upload starts, so the caller can discard
 * the blob by pathname if put() throws after possibly writing it.
 */
export async function storePaymentReceipt(
  orderNumber: string,
  file: File,
  onPathname?: (pathname: string) => void,
) {
  if (!/^BX-\d{4}$/.test(orderNumber)) throw new Error('Invalid order number.');
  // Validation and sanitisation happen before persistence: nothing reaches
  // the blob store until the bytes have proven what they are.
  const prepared = await preparePaymentReceipt(file);
  const token = blobToken();

  const pathname = generateReceiptPathname(orderNumber, prepared.extension);
  onPathname?.(pathname);
  const result = await put(pathname, prepared.body, {
    access: 'private',
    addRandomSuffix: false,
    contentType: prepared.contentType,
    maximumSizeInBytes: MAX_RECEIPT_SIZE,
    token,
  });
  return { url: result.url, pathname: result.pathname, contentType: result.contentType };
}

/**
 * Delete a previously stored receipt (orphan cleanup when the payment
 * record cannot be linked after the blob was written).
 *
 * Accepts the blob URL or its pathname, but only ever deletes objects this
 * module could have created — `receipts/BX-NNNN/<uuid>.<ext>` (legacy
 * jpg/png extensions included) — so a caller bug or hostile value can
 * never turn this into arbitrary blob deletion.
 */
export async function deletePaymentReceipt(urlOrPathname: string): Promise<void> {
  let pathname = urlOrPathname.trim();
  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = decodeURIComponent(new URL(pathname).pathname);
    } catch {
      throw new Error('Invalid receipt reference.');
    }
  }
  pathname = pathname.replace(/^\/+/, '');
  const receiptPathname = /^receipts\/BX-\d{4}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:webp|pdf|jpg|jpeg|png)$/;
  if (!receiptPathname.test(pathname)) throw new Error('Invalid receipt reference.');
  // Delete by the validated pathname, never the raw caller-supplied URL.
  await del(pathname, { token: blobToken() });
}
