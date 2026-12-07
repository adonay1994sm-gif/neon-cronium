"""Empaqueta el arte de los jefes del sector 1: CH-03, Atlas en furia, sus escoltas y la baliza (plan F3c),
y las tarjetas de presentación de Atlas y del subguardián (jefes-entrada-escena, 07/12).

Lee los originales del baúl en art-source/enemies/s1-jefes/ y escribe en assets/
las hojas del juego. Actualiza tamaño, sha256 y medidas en ASSET_MANIFEST.json.
Reproducible: mismas entradas, mismas salidas.
Uso: python3 scripts/build-s1-boss-assets.py
"""
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'art-source' / 'enemies' / 's1-jefes'
OUT = ROOT / 'assets'
MANIFEST = ROOT / 'ASSET_MANIFEST.json'


CARDS = {'boss_card_atlas_v1.webp': 'presentacion_atlas_v1.webp',
         'boss_card_subguardian_v1.webp': 'presentacion_subguardian_v1.webp'}


def save(image, name):
    path = OUT / name
    image.save(path, 'WEBP', quality=90, alpha_quality=100, method=6)
    return path


def scaled(source, scale):
    image = Image.open(SOURCE / source).convert('RGBA')
    return image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)


def main():
    # Celdas del juego: CH-03 y Atlas en furia de 800 a 384; escoltas y baliza de 256 a 192.
    written = [
        save(scaled('ch03_satelite_v1.webp', 384 / 800), 'ch03_satellite_atlas_v1.webp'),
        save(scaled('atlas_furia_v1.webp', 384 / 800), 'atlas_fury_atlas_v1.webp'),
        save(scaled('atlas_escoltas_v1.webp', .75), 'atlas_escorts_atlas_v1.webp'),
        save(scaled('baliza_v1.webp', .75), 'sector_beacon_atlas_v1.webp'),
        # Tarjetas de presentación: de 1080×1350 a 720×900.
        save(scaled('presentacion_atlas_v1.webp', 2 / 3), 'boss_card_atlas_v1.webp'),
        save(scaled('presentacion_subguardian_v1.webp', 2 / 3), 'boss_card_subguardian_v1.webp'),
    ]
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    by_path = {entry['path']: entry for entry in manifest['standalone']}
    for path in written:
        entry = by_path.get(f'assets/{path.name}')
        if entry is None:
            master = CARDS[path.name]
            entry = {'id': path.stem.replace('_', '-'), 'path': f'assets/{path.name}',
                     'master': f'art-source/enemies/s1-jefes/{master}', 'dimensions': '', 'format': 'webp-alpha',
                     'size': 0, 'sha256': '', 'activeRuntime': True, 'precache': True, 'status': 'IN_REVIEW',
                     'artisticAcceptance': 'PENDING_OWNER',
                     'origin': 'GPT a petición del propietario (encargo camp-art-jefes-presentacion)',
                     'version': 1, 'use': 'Escena de entrada del jefe: tarjeta de presentación en grande.'}
            manifest['standalone'].append(entry)
            manifest['assetCount'] += 1
        data = path.read_bytes()
        with Image.open(path) as image:
            entry['dimensions'] = f'{image.width}x{image.height}'
        # Por diferencia: repetir el script no cuenta dos veces.
        manifest['runtimeBytes'] += len(data) - entry['size']
        entry['size'] = len(data)
        entry['sha256'] = hashlib.sha256(data).hexdigest()
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    for path in written:
        print(path.relative_to(ROOT), path.stat().st_size)


if __name__ == '__main__':
    main()
