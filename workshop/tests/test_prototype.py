#!/usr/bin/env python3
"""Validate the static prototype, not native app or BLE behavior.

Install: python -m pip install playwright 'qrcode[pil]'
Browser: playwright install chromium (or set CHROMIUM_PATH to an installed executable).
Run: python tests/test_prototype.py
"""
from __future__ import annotations

import base64
import functools
import hashlib
import http.server
import json
import os
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'microbithex://?data:application/x-microbit-hex;base64,'


def run() -> None:
    """Use a localhost web server to test browser logic and exact bytes."""
    project = json.loads((ROOT / 'projects.json').read_text())['projects'][0]
    raw = (ROOT / project['hex']).read_bytes()
    assert len(raw) == project['sizeBytes']
    assert hashlib.sha256(raw).hexdigest() == project['sha256']
    for line in raw.splitlines():
        if line:
            record = bytes.fromhex(line[1:].decode('ascii'))
            assert line.startswith(b':') and len(record) == record[0] + 5 and sum(record) % 256 == 0
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/?projekt={project["id"]}'
    try:
        with sync_playwright() as pw:
            kwargs = {'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}
            browser = pw.chromium.launch(**kwargs)
            android = browser.new_context(**pw.devices['Pixel 7'], accept_downloads=True)
            page = android.new_page()
            page.goto(url)
            page.wait_for_function("document.querySelector('[data-platform=android]').getAttribute('aria-pressed') === 'true'")
            assert page.locator('#primary').get_attribute('download') == project['filename']
            with page.expect_download() as downloaded:
                page.locator('#primary').click()
            assert Path(downloaded.value.path()).read_bytes() == raw
            assert page.locator('#status').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            print('PASS Android UI detection + exact HEX download + mobile layout')
            android.close()
            ios = browser.new_context(**pw.devices['iPhone 13'])
            page = ios.new_page()
            page.goto(url)
            page.wait_for_function("document.querySelector('#primary').getAttribute('href')?.startsWith('microbithex://')")
            link = page.locator('#primary').get_attribute('href')
            assert link.startswith(PREFIX)
            assert base64.b64decode(link[len(PREFIX):], validate=True) == raw
            assert page.locator('#download').is_visible()
            assert page.locator('#browser').get_attribute('href') == project['editorUrl']
            page.locator('[data-platform=desktop]').click()
            assert page.locator('#primary').get_attribute('href') == project['editorUrl']
            page.locator('[data-platform=ios]').click()
            assert page.locator('#primary').get_attribute('href').startswith(PREFIX)
            print('PASS iOS UI detection + deep-link payload roundtrip + manual platform switching')
            ios.close()
            failed = browser.new_context(**pw.devices['iPhone 13'])
            page = failed.new_page()
            page.route('**/*.hex',lambda route:route.fulfill(status=404,body='not found'))
            page.goto(url)
            page.wait_for_function("document.querySelector('#primary-note').textContent.includes('Direktaufruf nicht verfügbar')")
            assert page.locator('#primary').get_attribute('download') == project['filename']
            assert page.locator('#browser').is_visible()
            print('PASS iOS failed prefetch → visible file and browser fallback')
            failed.close()
            desktop = browser.new_context(permissions=['clipboard-read','clipboard-write'])
            page = desktop.new_page(); page.goto(url)
            page.wait_for_function("document.querySelector('[data-platform=desktop]').getAttribute('aria-pressed') === 'true'")
            page.locator('#copy').click()
            page.wait_for_function("document.querySelector('#status').textContent.includes('kopiert')")
            assert page.evaluate('navigator.clipboard.readText()') == project['shareUrl']
            print('PASS copy exact MakeCode share URL')
            page.goto(url.replace(project['id'],'unknown'))
            page.wait_for_function("document.querySelector('#status').textContent.includes('nicht gefunden')")
            assert page.locator('#project-title').text_content() == project['title']
            print('PASS invalid project selector fallback')
            desktop.close()
            browser.close()
    finally:
        server.shutdown(); server.server_close()


if __name__ == '__main__':
    run()
