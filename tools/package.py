#!/usr/bin/env python3
"""Build the zips to distribute. Works on Windows, macOS and Linux (Python 3 only).

    python3 tools/package.py        (Windows: py tools/package.py)

dist/Cart-Deal-Finder-for-AliExpress-v<version>.zip    -> give this to users
dist/store-upload-v<version>.zip                       -> upload this to the Chrome Web Store / Edge Add-ons
                                                          (same files, manifest.json at the zip root)
dist/Order-Tracker-for-AliExpress-v<version>.zip       -> the optional add-on, for users
dist/order-tracker-store-upload-v<version>.zip         -> the add-on, for store uploads
"""
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NAME = 'Cart-Deal-Finder-for-AliExpress'
INCLUDE = ['manifest.json', '*.js', 'dashboard.html', 'START-HERE.html', 'COMMENCER-ICI.html',
           'README.md', 'PRIVACY.md', 'CHANGELOG.md', 'LICENSE', 'icons/*.png', '_locales/*/messages.json',
           'docs/USER_GUIDE.md', 'docs/GUIDE_UTILISATEUR.md', 'docs/images/*.png']


def files(base, include):
    out = []
    for pattern in include:
        found = sorted(p for p in base.glob(pattern) if p.is_file())
        if not found:
            raise SystemExit(f'missing: {pattern}')
        out += found
    return out


def build(base, include, name, store_name):
    version = json.loads((base / 'manifest.json').read_text(encoding='utf-8'))['version']
    dist = ROOT / 'dist'
    dist.mkdir(exist_ok=True)
    user_zip = dist / f'{name}-v{version}.zip'
    store_zip = dist / f'{store_name}-v{version}.zip'
    items = files(base, include)
    with zipfile.ZipFile(user_zip, 'w', zipfile.ZIP_DEFLATED) as zu, zipfile.ZipFile(store_zip, 'w', zipfile.ZIP_DEFLATED) as zs:
        for p in items:
            rel = p.relative_to(base).as_posix()
            zu.write(p, f'{name}/{rel}')
            zs.write(p, rel)
    print(f'{user_zip.relative_to(ROOT)}  (for users, {len(items)} files)')
    print(f'{store_zip.relative_to(ROOT)}  (for store uploads)')


ADDON = ROOT / 'companion' / 'order-tracker'
ADDON_INCLUDE = ['manifest.json', '*.js', 'orders.html', 'README.md', 'PRIVACY.md', 'LICENSE', 'icons/*.png', '_locales/*/messages.json']


def main():
    build(ROOT, INCLUDE, NAME, 'store-upload')
    build(ADDON, ADDON_INCLUDE, 'Order-Tracker-for-AliExpress', 'order-tracker-store-upload')


if __name__ == '__main__':
    main()
