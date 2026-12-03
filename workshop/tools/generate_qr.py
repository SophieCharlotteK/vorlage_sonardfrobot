#!/usr/bin/env python3
"""Generate printable PNG and SVG QR codes for each hosted workshop project.

Install: python -m pip install 'qrcode[pil]'
Run: python tools/generate_qr.py https://USER.github.io/REPOSITORY/
Only use the actual deployed HTTPS URL. No external QR service is contacted.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from urllib.parse import urlencode, urlsplit, urlunsplit

import qrcode
from qrcode.image.svg import SvgPathFillImage

ROOT = Path(__file__).resolve().parents[1]


def project_url(base: str, project_id: str) -> str:
    """Append a project selector to the deployed workshop page."""
    url = urlsplit(base)
    if url.scheme != 'https' or not url.netloc or url.query or url.fragment:
        raise ValueError('Bitte die veröffentlichte HTTPS-Basis-URL ohne Query/Fragment angeben.')
    path = url.path or '/'
    if not path.endswith('/') and not path.endswith('.html'):
        path += '/'
    return urlunsplit((url.scheme, url.netloc, path, urlencode({'projekt': project_id}), ''))


def generate(base: str, output: Path) -> None:
    """Create high-contrast codes with the required four-module quiet zone."""
    projects = json.loads((ROOT / 'projects.json').read_text(encoding='utf-8'))['projects']
    output.mkdir(parents=True, exist_ok=True)
    for project in projects:
        target = project_url(base, project['id'])
        stem = output / f"{project['number']}-{project['id']}"
        code = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=12, border=4)
        code.add_data(target)
        code.make(fit=True)
        code.make_image(fill_color='black', back_color='white').save(stem.with_suffix('.png'))
        code.make_image(image_factory=SvgPathFillImage).save(str(stem.with_suffix('.svg')))
        print(f'{stem.name}: {target}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base_url', help='Tatsächliche GitHub-Pages-HTTPS-Adresse')
    parser.add_argument('--output', type=Path, default=ROOT / 'qrcodes')
    args = parser.parse_args()
    generate(args.base_url, args.output)
