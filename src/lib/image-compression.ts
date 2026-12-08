// Image-compression settings, shared by the client-side (canvas) path in
// lib/client-uploads.ts and the server-side (sharp) path in lib/uploads.ts
// so both apply the same rules. This module has no imports, so it is safe
// to import from client components.
//
// Adapted from the Moza Flutter reel (Dec 2026): compress BEFORE upload.
// The pipeline is MECHANICAL, not a fixed-quality guess: measure the image,
// decide from the measurements, verify the result.
//
// Largest displayed dimension of an uploaded photo, in CSS pixels, is the
// product-page main gallery (src/app/products/[id]/page.tsx): the stage is
// h-[450px] on sm+ inside a ~640px-wide column and the image is max-h 85% /
// max-w 85% of it, so the largest displayed dimension is ~544 CSS px.
// 544 x 2 (retina DPR) = 1088, so 1200 covers the largest display at 2x
// with margin. Thumbnails are 80px. Nothing displays an uploaded photo
// larger than this.
export const MAX_UPLOAD_IMAGE_LONG_EDGE = 1200

// Size target for the adaptive loop: ~150 KB, the reel's 146 KB order of
// magnitude. This is a SOFT goal — see UPLOAD_QUALITY_FLOOR.
export const UPLOAD_TARGET_BYTES = 150 * 1024

// Adaptive quality loop (lossy WebP): start at 85, step down only while the
// encode is over target. The floor is a HARD constraint: NEVER below 70.
// If the target cannot be met without going below the floor, stop at the
// floor and accept the larger file — a slightly bigger good-looking photo
// always beats a small bad-looking one. If the first encode (85) is already
// under target, keep 85; do not step up further.
export const UPLOAD_QUALITY_STEPS = [85, 80, 75, 70] as const
export const UPLOAD_QUALITY_FLOOR = 70

// Content analysis (server-side, lib/uploads.ts): measured on a downsampled
// copy, long edge at most 96px, raw RGB pixels.
//   D = distinct colors after quantizing each channel to 4 bits
//       (16 levels/channel, 4096 buckets).
//   E = edge share: fraction of horizontal neighbour pixel pairs whose
//       luminance differs by more than EDGE_LUMINANCE_DELTA.
// An image is FLAT/GRAPHIC when D <= FLAT_MAX_DISTINCT_COLORS (few colors:
// logos, solid graphics) OR E >= FLAT_MIN_EDGE_SHARE (sharp edges: text,
// screenshots, line art). Otherwise it is PHOTOGRAPHIC.
//
// Calibrated 2026-12-08 on real workspace files (96px downsample):
//   telephoto JPEG (photo)      D=465  E=0.120  -> photo
//   11 Pro Max hero (photo)     D=103  E=0.096  -> photo
//   orange product PNG (photo)  D=165  E=0.066  -> photo
//   iPhone 11 black PNG (photo) D=75   E=0.125  -> photo
//   boox logo white PNG (flat)  D=2    E=0.201  -> flat
//   boox logo JPG (flat)        D=37   E=0.190  -> flat
//   neon logo PNG (flat)        D=477  E=0.216  -> flat (glow gradients
//                                        inflate D, but sharp edges give
//                                        it away via E)
// Flat-area share was also measured and NOT used: product photos on white
// backgrounds have flat shares (0.61-0.78) as high as graphics (0.54-0.65),
// so it does not discriminate. A misclassification is benign by design:
// a photo called flat only costs one extra (losing) lossless encode, and
// a graphic called photo only loses the lossless candidate.
export const CONTENT_ANALYSIS_MAX_EDGE = 96
export const FLAT_MAX_DISTINCT_COLORS = 64
export const FLAT_MIN_EDGE_SHARE = 0.15
export const EDGE_LUMINANCE_DELTA = 24
