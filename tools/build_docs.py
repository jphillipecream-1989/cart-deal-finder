#!/usr/bin/env python3
"""Build START-HERE.html (EN) and COMMENCER-ICI.html (FR) from the Markdown guides.

Usage:  python3 tools/build_docs.py      (needs: pip install markdown)

The pages are plain HTML with embedded CSS and no scripts, so they open both
from the unzipped folder (double-click) and from the extension's Help tab.
"""
import re
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parent.parent

PAGES = [
    ('docs/USER_GUIDE.md', 'START-HERE.html', 'en', 'Cart Deal Finder for AliExpress: User Guide'),
    ('docs/GUIDE_UTILISATEUR.md', 'COMMENCER-ICI.html', 'fr', "Cart Deal Finder pour AliExpress : guide d'utilisation"),
]

# Links in the Markdown are relative to docs/; the HTML pages live at the package root.
LINKS = {
    'images/': 'docs/images/',
    '../PRIVACY.md': 'PRIVACY.md',
    'USER_GUIDE.md': 'START-HERE.html',
    'GUIDE_UTILISATEUR.md': 'COMMENCER-ICI.html',
}


def github_slug(value, separator='-'):
    """Same anchors as GitHub, so the links work in both the .md and the .html."""
    value = re.sub(r'[^\w\- ]', '', value.strip().lower())
    return value.replace(' ', separator)


def fix_links(html):
    def repl(m):
        attr, url = m.group(1), m.group(2)
        for old, new in LINKS.items():
            if url.startswith(old):
                url = new + url[len(old):]
                break
        return f'{attr}="{url}"'
    return re.sub(r'(href|src)="([^"#][^"]*)"', repl, html)


CSS = """
:root { --fg:#1d1d1f; --muted:#5b5b66; --bg:#ffffff; --soft:#f5f5f7; --line:#e3e3e8; --accent:#e62e04; --ok:#0a7a3a; }
@media (prefers-color-scheme: dark) {
  :root { --fg:#ececf1; --muted:#a6a6b3; --bg:#16161a; --soft:#202027; --line:#33333d; --accent:#ff6a3d; --ok:#4ccf83; }
  img { filter: brightness(.92); }
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.6 -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
main { max-width: 880px; margin: 0 auto; padding: 32px 24px 80px; }
h1 { font-size: 30px; line-height: 1.25; margin: 8px 0 4px; }
h2 { font-size: 22px; margin: 48px 0 12px; padding-top: 16px; border-top: 1px solid var(--line); }
h3 { font-size: 18px; margin: 28px 0 8px; }
a { color: var(--accent); }
p, li { margin: 8px 0; }
ul, ol { padding-left: 24px; }
hr { display: none; }
code { font: 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: var(--soft); padding: 1px 6px; border-radius: 5px; }
blockquote { margin: 16px 0; padding: 12px 16px; background: var(--soft); border-left: 4px solid var(--accent); border-radius: 0 10px 10px 0; }
blockquote p { margin: 4px 0; }
img { display: block; max-width: 100%; height: auto; margin: 16px auto; border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 4px 18px rgba(0,0,0,.08); }
table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14.5px; }
th, td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid var(--line); }
th { background: var(--soft); }
td strong:only-child { color: var(--fg); }
tr:has(> td:first-child > strong:only-child):has(> td:nth-child(2):empty) td { background: var(--soft); padding-top: 14px; }
.top { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 14px; color: var(--muted); }
.brand { display: flex; align-items: center; gap: 10px; font-weight: 600; color: var(--fg); }
.brand img { width: 32px; height: 32px; margin: 0; border: 0; box-shadow: none; border-radius: 0; }
#toc-anchor + ol, h2#contents + ol, h2#sommaire + ol { columns: 2; column-gap: 32px; }
@media (max-width: 640px) { h2#contents + ol, h2#sommaire + ol { columns: 1; } }
@media print { img { box-shadow: none; } h2 { break-after: avoid; } img, table { break-inside: avoid; } }
"""

TEMPLATE = """<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<link rel="icon" href="icons/icon48.png">
<style>{css}</style>
</head>
<body>
<main>
<div class="top"><span class="brand"><img src="icons/icon48.png" alt="">Cart Deal Finder</span><a href="{other_href}">{other_label}</a></div>
{body}
</main>
</body>
</html>
"""


def build():
    for src, out, lang, title in PAGES:
        text = (ROOT / src).read_text(encoding='utf-8')
        md = markdown.Markdown(extensions=['tables', 'fenced_code', 'sane_lists', 'toc'],
                               extension_configs={'toc': {'slugify': github_slug}})
        body = fix_links(md.convert(text))
        other = 'COMMENCER-ICI.html' if lang == 'en' else 'START-HERE.html'
        other_label = 'Français' if lang == 'en' else 'English'
        html = TEMPLATE.format(lang=lang, title=title, css=CSS.strip(), body=body,
                               other_href=other, other_label=other_label)
        (ROOT / out).write_text(html, encoding='utf-8')
        print(f'{src} -> {out} ({len(html) // 1024} KB)')


if __name__ == '__main__':
    build()
