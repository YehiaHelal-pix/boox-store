import { put } from '@vercel/blob';

const MAX_RECEIPT_SIZE = 10 * 1024 * 1024;

async function hasExpectedFileSignature(file: File): Promise<boolean> {
  const prefix = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === 'image/jpeg') return prefix[0] === 0xff && prefix[1] === 0xd8 && prefix[2] === 0xff;
  if (file.type === 'image/png') return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => prefix[index] === byte);
  if (file.type === 'image/webp') return String.fromCharCode(...prefix.slice(0, 4)) === 'RIFF' && String.fromCharCode(...prefix.slice(8, 12)) === 'WEBP';
  if (file.type === 'application/pdf') return String.fromCharCode(...prefix.slice(0, 5)) === '%PDF-';
  return false;
}

/** Store transfer evidence privately; persist only the returned metadata URL in Neon. */
export async function storePaymentReceipt(orderNumber: string, file: File) {
  if (!/^BX-\d{4}$/.test(orderNumber)) throw new Error('Invalid order number.');
  if (file.size < 1 || file.size > MAX_RECEIPT_SIZE) throw new Error('Receipt must be no larger than 10 MB.');
  if (!(await hasExpectedFileSignature(file))) throw new Error('Receipt must be a valid JPEG, PNG, WebP, or PDF file.');
  const token = process.env.BLOB_V2_READ_WRITE_TOKEN;
  if (!token) throw new Error('Receipt storage is not configured.');

  const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
  const result = await put(`receipts/${orderNumber}/${crypto.randomUUID()}.${extension}`, file, {
    access: 'private',
    addRandomSuffix: false,
    contentType: file.type,
    maximumSizeInBytes: MAX_RECEIPT_SIZE,
    token,
  });
  return { url: result.url, pathname: result.pathname, contentType: result.contentType };
}
