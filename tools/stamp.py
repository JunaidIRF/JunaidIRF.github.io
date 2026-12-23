#!/usr/bin/env python3
"""Refresh the ?v= fingerprint on every /assets/ link in the HTML pages.

Run it after changing anything in assets/:  python3 tools/stamp.py
Browsers cache the old file for a while, so a changed file needs a new link.
The font is left out on purpose: site.css loads it by its plain address.
"""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINK = re.compile(r'(/assets/[\w./-]+\.(?:css|js|webp|jpg|png|svg|mp4))(?:\?v=[0-9a-f]+)?')


def stamped(match):
    file = ROOT / match[1].lstrip('/')
    if not file.is_file():
        raise SystemExit(f'Missing file: {match[1]}')
    return f'{match[1]}?v={hashlib.md5(file.read_bytes()).hexdigest()[:8]}'


for page in sorted(ROOT.glob('*.html')):
    page.write_text(LINK.sub(stamped, page.read_text('utf-8')), 'utf-8')
    print('stamped', page.name)
