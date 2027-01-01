#!/usr/bin/env python3
"""Extract iPhone product media (images + video) per model/colour from
Tradeline's public Shopify storefront JSON, organise it under
public/media/models/<model>/<colour>/, and generate
src/lib/tradeline-media.generated.ts + assets/tradeline-media/manifest.json.

Prices are NEVER read into our catalog — Boox stays quote-only
(«اطلب عرض سعر») until the owner enters his own prices.
Videos are transcoded to a light silent 480p MP4 (faststart) and are
only loaded by the UI when the customer presses play.
Re-runnable: existing files are kept, the manifest is regenerated.
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://tradelinestores.com'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; BooxStoreCatalog/1.0)'}
TITLE = re.compile(
    r'^(iPhone (?:18 Pro Max|18 Pro|17e|17|16e|16|15|Air|Duo)) (\d+(?:GB|TB)) (.+)$'
)
MODEL_SLUG = {
    'iPhone Duo': 'iphone-duo', 'iPhone 18 Pro': 'iphone-18-pro',
    'iPhone 18 Pro Max': 'iphone-18-pro-max', 'iPhone 17': 'iphone-17',
    'iPhone 17e': 'iphone-17e', 'iPhone Air': 'iphone-air',
    'iPhone 16': 'iphone-16', 'iPhone 16e': 'iphone-16e',
    'iPhone 15': 'iphone-15',
}
# Arabic colour names + swatch hex (display only, from the colour name).
COLORS = {
    'Black': ('أسود', '#1c1c1e'), 'Space Black': ('أسود فضائي', '#2e2c2e'),
    'White': ('أبيض', '#f2f2f0'), 'Cloud White': ('أبيض سحابي', '#f5f3ee'),
    'Star White': ('أبيض نجمي', '#f4f1ea'), 'Silver': ('فضي', '#d8d8dc'),
    'Glacier': ('جليدي', '#cfdde6'), 'Burgundy': ('برغندي', '#5e1224'),
    'Night Sky': ('سماء ليلية', '#232a3d'), 'Lavender': ('لافندر', '#c9c3e0'),
    'Mist Blue': ('أزرق ضبابي', '#b9cdd6'), 'Sage': ('أخضر مريمي', '#b7c2ad'),
    'Soft Pink': ('وردي ناعم', '#f2d3d8'), 'Pink': ('وردي', '#eec9d2'),
    'Blue': ('أزرق', '#a9c2d8'), 'Ultramarine': ('أزرق فائق', '#4a5fa5'),
    'Sky Blue': ('أزرق سماوي', '#bcd6e8'), 'Light Gold': ('ذهبي فاتح', '#e6d3ae'),
}
STORAGE_ORDER = ['128GB', '256GB', '512GB', '1TB', '2TB']


def get_json(url):
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read())
        except Exception as e:  # 429 etc — back off, never hammer
            print(f'  retry {url} ({e})', file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f'failed: {url}')


def download(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return os.path.getsize(dest)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r, open(dest + '.part', 'wb') as f:
        while True:
            chunk = r.read(1 << 20)
            if not chunk:
                break
            f.write(chunk)
    os.replace(dest + '.part', dest)
    return os.path.getsize(dest)


def slugify(text):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')


def main():
    # 1) Full product map (paginated public products.json).
    products = []
    for page in range(1, 20):
        batch = get_json(f'{BASE}/products.json?limit=250&page={page}').get('products', [])
        if not batch:
            break
        products += batch
        time.sleep(1)
    print(f'products scanned: {len(products)}')

    combos = {}          # (model, colour) -> representative handle
    storages = defaultdict(set)
    for p in products:
        m = TITLE.match(p['title'])
        if not m or 'Bundle' in m.group(3):
            continue
        storages[m.group(1)].add(m.group(2))
        combos.setdefault((m.group(1), m.group(3)), p['handle'])
    print(f'model/colour combos: {len(combos)}')

    manifest = {'source': BASE, 'models': {}}
    for (model, colour), handle in sorted(combos.items()):
        mslug, cslug = MODEL_SLUG[model], slugify(colour)
        rel = f'media/models/{mslug}/{cslug}'
        out_dir = os.path.join(ROOT, 'public', rel)
        data = get_json(f'{BASE}/products/{handle}.js')
        time.sleep(0.5)
        images, video = [], None
        img_index = 0
        for media in sorted(data.get('media', []), key=lambda x: x.get('position', 0)):
            if media['media_type'] == 'image':
                img_index += 1
                name = f'{img_index:02d}.jpg'
                src = media['src']
                url = src + ('&' if '?' in src else '?') + 'width=1080'
                size = download(url, os.path.join(out_dir, name))
                images.append({'src': f'/{rel}/{name}', 'width': 1080,
                               'height': round(1080 / (media.get('aspect_ratio') or 1)),
                               'bytes': size})
            elif media['media_type'] == 'video' and video is None:
                sources = [s for s in media['sources']
                           if s['format'] == 'mp4' and s['height'] <= 480]
                if not sources:
                    continue
                raw = os.path.join(out_dir, 'video-raw.mp4')
                download(sources[0]['url'], raw)
                dest = os.path.join(out_dir, 'video.mp4')
                if not os.path.exists(dest):
                    subprocess.run(
                        ['ffmpeg', '-y', '-v', 'error', '-i', raw, '-an',
                         '-c:v', 'libx264', '-crf', '30', '-preset', 'medium',
                         '-movflags', '+faststart', dest], check=True)
                os.remove(raw)
                poster = media.get('preview_image', {}).get('src')
                poster_rel = None
                if poster:
                    purl = poster + ('&' if '?' in poster else '?') + 'width=1080'
                    download(purl, os.path.join(out_dir, 'video-poster.jpg'))
                    poster_rel = f'/{rel}/video-poster.jpg'
                video = {'src': f'/{rel}/video.mp4', 'poster': poster_rel,
                         'durationMs': media.get('duration'),
                         'bytes': os.path.getsize(dest)}
        ar, hexv = COLORS.get(colour, (colour, '#888888'))
        entry = manifest['models'].setdefault(mslug, {
            'slug': mslug, 'name': model,
            'storages': sorted(storages[model], key=STORAGE_ORDER.index),
            'colors': []})
        entry['colors'].append({
            'id': cslug, 'en': colour, 'ar': ar, 'hex': hexv,
            'sourceHandle': handle, 'images': images, 'video': video})
        print(f"{model} / {colour}: {len(images)} images, "
              f"video={'yes' if video else 'NO'}")

    os.makedirs(os.path.join(ROOT, 'assets/tradeline-media'), exist_ok=True)
    with open(os.path.join(ROOT, 'assets/tradeline-media/manifest.json'), 'w') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)

    ts = ('// GENERATED by scripts/extract-tradeline-media.py — do not edit.\n'
          '// Product media extracted per model/colour; NO prices are taken\n'
          '// from the source — Boox stays quote-only until the owner prices.\n'
          'export interface TradelineImage { src: string; width: number; height: number }\n'
          'export interface TradelineVideo { src: string; poster: string | null; durationMs: number | null }\n'
          'export interface TradelineColor { id: string; en: string; ar: string; hex: string; images: TradelineImage[]; video: TradelineVideo | null }\n'
          'export interface TradelineModel { slug: string; name: string; storages: string[]; colors: TradelineColor[] }\n\n'
          'export const TRADELINE_MEDIA: Record<string, TradelineModel> = ')
    slim = {slug: {**m, 'colors': [
        {k: c[k] for k in ('id', 'en', 'ar', 'hex')} | {'video': ({k: c['video'][k] for k in ('src', 'poster', 'durationMs')} if c['video'] else None)} |
        {'images': [{k: i[k] for k in ('src', 'width', 'height')} for i in c['images']]}
        for c in m['colors']]} for slug, m in manifest['models'].items()}
    ts += json.dumps(slim, ensure_ascii=False, indent=1) + '\n'
    with open(os.path.join(ROOT, 'src/lib/tradeline-media.generated.ts'), 'w') as f:
        f.write(ts)
    total_img = sum(len(c['images']) for m in manifest['models'].values() for c in m['colors'])
    total_vid = sum(1 for m in manifest['models'].values() for c in m['colors'] if c['video'])
    print(f'DONE models={len(manifest["models"])} images={total_img} videos={total_vid}')


if __name__ == '__main__':
    main()
