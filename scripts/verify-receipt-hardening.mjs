/**
 * Focused verification for src/lib/receipts.ts (no test runner in this repo).
 *
 * Run: npm run test:receipts
 * Requires Node >= 22.18 (imports the TypeScript module via built-in type
 * stripping) and installed dependencies (sharp). The MODULE_TYPELESS_PACKAGE_JSON
 * warning is expected and harmless (adding "type": "module" would affect Next).
 * No network, no blob token:
 * deletion is only exercised on references that must be rejected locally.
 */
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { deletePaymentReceipt, detectReceiptContentType, preparePaymentReceipt } from '../src/lib/receipts.ts';

let passed = 0;
function ok(name) {
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

const file = (bytes, type, name = 'receipt') => new File([bytes], name, { type });

// --- Fixtures -------------------------------------------------------------
// JPEG carrying EXIF copyright/artist + GPS and orientation 6 (90° CW),
// i.e. exactly what a phone photo of a paper receipt contains.
const exifJpeg = await sharp({
  create: { width: 40, height: 20, channels: 3, background: { r: 200, g: 30, b: 30 } },
})
  .jpeg()
  .withMetadata({
    orientation: 6,
    exif: {
      IFD0: { Copyright: 'SECRET-COPYRIGHT', Artist: 'SECRET-ARTIST' },
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLatitude: '30/1 0/1 0/1',
        GPSLongitudeRef: 'E',
        GPSLongitude: '31/1 0/1 0/1',
      },
    },
  })
  .toBuffer();

const png = await sharp({
  create: { width: 3000, height: 100, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .png()
  .toBuffer();

const webp = await sharp({
  create: { width: 30, height: 30, channels: 3, background: { r: 10, g: 120, b: 60 } },
})
  .webp()
  .toBuffer();

const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

// --- Magic-byte detection, independent of claimed type --------------------
assert.equal(detectReceiptContentType(exifJpeg), 'image/jpeg');
assert.equal(detectReceiptContentType(png), 'image/png');
assert.equal(detectReceiptContentType(webp), 'image/webp');
assert.equal(detectReceiptContentType(pdf), 'application/pdf');
assert.equal(detectReceiptContentType(Buffer.from('GIF89a......')), null);
assert.equal(detectReceiptContentType(Buffer.alloc(0)), null);
ok('detectReceiptContentType reads magic bytes only');

// --- Claimed/detected mismatch is rejected --------------------------------
await assert.rejects(() => preparePaymentReceipt(file(png, 'image/jpeg')), /valid JPEG, PNG, WebP, or PDF/);
await assert.rejects(() => preparePaymentReceipt(file(pdf, 'image/png')), /valid JPEG, PNG, WebP, or PDF/);
await assert.rejects(() => preparePaymentReceipt(file(exifJpeg, 'application/pdf')), /valid JPEG, PNG, WebP, or PDF/);
await assert.rejects(() => preparePaymentReceipt(file(exifJpeg, '')), /valid JPEG, PNG, WebP, or PDF/);
await assert.rejects(
  () => preparePaymentReceipt(file(Buffer.from('<html><script>alert(1)</script>'), 'image/png')),
  /valid JPEG, PNG, WebP, or PDF/,
);
ok('magic/claimed MIME mismatch rejected (incl. empty claimed type)');

// --- EXIF/GPS strip + auto-rotate + WebP re-encode -------------------------
const inputMeta = await sharp(exifJpeg).metadata();
assert.ok(inputMeta.exif?.includes('SECRET-COPYRIGHT'), 'fixture must actually carry EXIF');
assert.equal(inputMeta.orientation, 6);

const preparedJpeg = await preparePaymentReceipt(file(exifJpeg, 'image/jpeg'));
assert.equal(preparedJpeg.contentType, 'image/webp');
assert.equal(preparedJpeg.extension, 'webp');
assert.equal(detectReceiptContentType(preparedJpeg.body), 'image/webp');
assert.ok(!preparedJpeg.body.includes('SECRET-COPYRIGHT'));
assert.ok(!preparedJpeg.body.includes('SECRET-ARTIST'));
const outputMeta = await sharp(preparedJpeg.body).metadata();
assert.equal(outputMeta.format, 'webp');
assert.equal(outputMeta.exif, undefined, 'EXIF/GPS must not survive re-encode');
assert.equal(outputMeta.xmp, undefined);
assert.equal(outputMeta.icc, undefined);
assert.ok(outputMeta.orientation === undefined || outputMeta.orientation === 1);
// Orientation 6 applied to pixels: 40x20 becomes 20x40.
assert.equal(outputMeta.width, 20);
assert.equal(outputMeta.height, 40);
ok('JPEG re-encoded to WebP: EXIF/GPS stripped, orientation applied');

// --- Dimension cap + alpha flatten -----------------------------------------
const preparedPng = await preparePaymentReceipt(file(png, 'image/png'));
const pngMeta = await sharp(preparedPng.body).metadata();
assert.equal(pngMeta.width, 2400, 'longest edge capped at 2400px');
assert.equal(pngMeta.height, 80);
assert.equal(pngMeta.hasAlpha, false, 'transparency flattened onto white');
ok('PNG capped at 2400px longest edge, alpha flattened');

// --- WebP input round-trips through re-encode ------------------------------
const preparedWebp = await preparePaymentReceipt(file(webp, 'image/webp'));
assert.equal(detectReceiptContentType(preparedWebp.body), 'image/webp');
ok('WebP input re-encoded as WebP');

// --- Corrupt image with valid magic is rejected ----------------------------
const corruptJpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 0x41)]);
await assert.rejects(() => preparePaymentReceipt(file(corruptJpeg, 'image/jpeg')), /valid JPEG, PNG, WebP, or PDF/);
ok('corrupt image behind valid magic rejected at decode');

// --- PDF: kept byte-for-byte, trailer required ------------------------------
const preparedPdf = await preparePaymentReceipt(file(pdf, 'application/pdf'));
assert.equal(preparedPdf.contentType, 'application/pdf');
assert.equal(preparedPdf.extension, 'pdf');
assert.ok(preparedPdf.body.equals(pdf), 'PDF stored unchanged');
await assert.rejects(
  () => preparePaymentReceipt(file(Buffer.from('%PDF-1.4\nno trailer here'), 'application/pdf')),
  /valid JPEG, PNG, WebP, or PDF/,
);
ok('PDF kept as-is after magic + %%EOF trailer check');

// --- deletePaymentReceipt refuses anything it did not create ---------------
for (const bad of [
  'https://store.example.com/other/123e4567-e89b-12d3-a456-426614174000.webp',
  'receipts/BX-1234/../../secret.webp',
  'receipts/BX-1234/not-a-uuid.webp',
  'receipts/BX-12345/123e4567-e89b-12d3-a456-426614174000.webp',
  'receipts/BX-1234/123e4567-e89b-12d3-a456-426614174000.exe',
  'not a url at all',
]) {
  await assert.rejects(() => deletePaymentReceipt(bad), /Invalid receipt reference/);
}
ok('deletePaymentReceipt rejects non-receipt references before any network call');

console.log(`\nPASS: ${passed} receipt-hardening checks`);
