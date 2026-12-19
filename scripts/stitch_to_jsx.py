#!/usr/bin/env python3
"""Convert Stitch screen HTML exports into React page components.

Usage:
    python3 scripts/stitch_to_jsx.py <stitch_screens_dir> [--force] [--only slug1,slug2]

What it does for each screen in stitch_routes.ROUTES:
  * keeps only the page body (the shared header/footer become layout components);
  * swaps the portal/account navigation <aside> for a <PortalSidebar /> component;
  * converts HTML to JSX (className, htmlFor, style objects, defaultValue, SVG attrs...);
  * rewrites design links to app routes and uses <Link> for internal links;
  * maps embedded images to /images/<file>;
  * converts US dollar prices to South African Rand (R).

Existing page files are NOT overwritten unless --force is given, so hand-built
pages are safe. Also writes src/app/routeManifest.js.
"""
import html
import json
import os
import re
import sys
from html.parser import HTMLParser

sys.path.insert(0, os.path.dirname(__file__))
from stitch_routes import GROUP_DIR, HREF_ALIASES, ROUTES, SAMPLE_PARAMS  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
INLINE = {'span', 'a', 'strong', 'em', 'b', 'i', 'code', 'small', 'abbr', 'time', 'mark', 'sup', 'sub', 'label', 'button', 'img', 'kbd'}

ATTR_MAP = {
    'class': 'className', 'for': 'htmlFor', 'tabindex': 'tabIndex', 'colspan': 'colSpan', 'rowspan': 'rowSpan',
    'maxlength': 'maxLength', 'minlength': 'minLength', 'readonly': 'readOnly', 'autocomplete': 'autoComplete',
    'autofocus': 'autoFocus', 'inputmode': 'inputMode', 'enctype': 'encType', 'crossorigin': 'crossOrigin',
    'srcset': 'srcSet', 'datetime': 'dateTime', 'spellcheck': 'spellCheck', 'contenteditable': 'contentEditable',
    'novalidate': 'noValidate', 'frameborder': 'frameBorder', 'allowfullscreen': 'allowFullScreen',
    'viewbox': 'viewBox', 'preserveaspectratio': 'preserveAspectRatio', 'stroke-width': 'strokeWidth',
    'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin', 'stroke-dasharray': 'strokeDasharray',
    'stroke-dashoffset': 'strokeDashoffset', 'fill-rule': 'fillRule', 'clip-rule': 'clipRule',
    'stop-color': 'stopColor', 'stop-opacity': 'stopOpacity', 'fill-opacity': 'fillOpacity',
    'stroke-opacity': 'strokeOpacity', 'xlink:href': 'xlinkHref', 'xmlns:xlink': 'xmlnsXlink',
    'text-anchor': 'textAnchor', 'dominant-baseline': 'dominantBaseline', 'font-size': 'fontSize',
    'font-family': 'fontFamily', 'font-weight': 'fontWeight', 'stroke-miterlimit': 'strokeMiterlimit',
    'clip-path': 'clipPath', 'gradientunits': 'gradientUnits', 'gradienttransform': 'gradientTransform',
    'patternunits': 'patternUnits', 'accept-charset': 'acceptCharset', 'formnovalidate': 'formNoValidate',
}
BOOL_ATTRS = {'disabled', 'required', 'readOnly', 'autoFocus', 'multiple', 'hidden', 'noValidate', 'open', 'allowFullScreen'}
DROP_ATTR_PREFIX = ('data-stitch', 'data-design-text-token', 'data-component-')


# --------------------------------------------------------------------------- DOM
class Node:
    def __init__(self, tag, attrs=None, parent=None):
        self.tag, self.attrs, self.parent, self.children = tag, dict(attrs or []), parent, []


class Builder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.root = Node('#root')
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.children.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.children.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent

    def _text(self, data):
        kids = self.cur.children
        if kids and isinstance(kids[-1], str):
            kids[-1] += data
        else:
            kids.append(data)

    def handle_data(self, data):
        self._text(data)

    def handle_entityref(self, name):
        self._text(html.unescape(f'&{name};'))

    def handle_charref(self, name):
        self._text(html.unescape(f'&#{name};'))

    def handle_comment(self, data):
        self.cur.children.append(('#comment', data))


def find_all(node, pred):
    out = []
    for c in node.children:
        if isinstance(c, Node):
            if pred(c):
                out.append(c)
            out.extend(find_all(c, pred))
    return out


def text_of(node):
    parts = []
    for c in node.children:
        if isinstance(c, str):
            parts.append(c)
        elif isinstance(c, Node):
            parts.append(text_of(c))
    return ''.join(parts)


# ------------------------------------------------------------------------ routes
def route_path(slug):
    path = ROUTES[slug][1]
    for k, v in SAMPLE_PARAMS.items():
        path = path.replace(k, v)
    return '/' if path == '*' else path


def resolve_href(href):
    """Return (internal_path or None, external_href or None)."""
    if not href:
        return None, '#'
    if href.startswith(('http://', 'https://', 'mailto:', 'tel:')):
        return None, href
    key = None
    m = re.match(r'(?:\.\./)+([^/]+)/[^/]*\.html(#.*)?$', href)
    if m:
        key = m.group(1)
    elif href.startswith('#'):
        key = href[1:]
    if key is None:
        return None, href
    if key in HREF_ALIASES:
        return route_path(HREF_ALIASES[key]), None
    if key in ROUTES:
        return route_path(key), None
    # Common design anchors that point at specific vendors/categories.
    if key.startswith('vendor-'):
        return '/vendors/' + key[len('vendor-'):], None
    if key.startswith(('category-', 'sub-')):
        return '/category/' + key.split('-', 1)[1], None
    if key.startswith(('product-', 'prod-')):
        return route_path('product-detail'), None
    if key.startswith(('admin-', 'warehouse-', 'dc-', 'rp-', 'dp-', 'vendor-', 'account-')):
        prefix = key.split('-')[0]
        best = [s for s in ROUTES if s.startswith({'rp': 'retail-point', 'dp': 'delivery-partner'}.get(prefix, prefix))]
        rest = key.split('-', 1)[1] if '-' in key else ''
        for s in best:
            if rest and rest in s:
                return route_path(s), None
    return None, '#'


# ----------------------------------------------------------------------- emitter
def jsx_string(s):
    return json.dumps(s, ensure_ascii=False)


def to_rand(s):
    s = re.sub(r'-\$(?=\d)', '-R', s)
    s = re.sub(r'\$(?=\d)', 'R', s)
    s = s.replace('USD', 'ZAR')
    return s


def style_obj(style):
    items = []
    for decl in style.split(';'):
        if ':' not in decl:
            continue
        k, v = decl.split(':', 1)
        k, v = k.strip(), v.strip()
        if not k:
            continue
        if k.startswith('--'):
            key = jsx_string(k)
        else:
            key = re.sub(r'-([a-z])', lambda m: m.group(1).upper(), k)
            if key.startswith('Ms'):
                key = 'ms' + key[2:]
        items.append(f'{key}: {jsx_string(v)}')
    return '{{ ' + ', '.join(items) + ' }}'


class Emitter:
    def __init__(self, slug):
        self.slug = slug
        self.uses_link = False
        self.uses_sidebar = False
        self.uses_prevent = False
        self.lines = []

    def emit(self, node, depth, parent=None):
        pad = '  ' * depth
        if isinstance(node, tuple):  # comment
            text = node[1].strip().replace('*/', '* /')
            if text and not text.startswith('COMPONENT'):
                self.lines.append(f'{pad}{{/* {text} */}}')
            return
        if isinstance(node, str):
            return
        if node.tag in ('script', 'style', 'link', 'meta'):
            return
        if getattr(node, 'is_sidebar', False):
            self.uses_sidebar = True
            cls = node.attrs.get('class', '')
            self.lines.append(f'{pad}<PortalSidebar className={jsx_string(cls)} />')
            return
        tag, attrs = node.tag, self.convert_attrs(node)
        if tag == 'a':
            internal, external = resolve_href(node.attrs.get('href'))
            attrs = [a for a in attrs if not a.startswith('href=')]
            if internal is not None:
                self.uses_link = True
                tag = 'Link'
                attrs.insert(0, f'to={jsx_string(internal)}')
            else:
                attrs.insert(0, f'href={jsx_string(external)}')
        if node.tag == 'form':
            self.uses_prevent = True
            attrs.append('onSubmit={preventSubmit}')
        attr_s = (' ' + ' '.join(attrs)) if attrs else ''
        kids = self.children_tokens(node)
        if node.tag in VOID or not kids:
            self.lines.append(f'{pad}<{tag}{attr_s} />')
            return
        # Single short text child: keep on one line.
        if len(kids) == 1 and kids[0][0] == 'text' and len(kids[0][1]) < 90:
            self.lines.append(f'{pad}<{tag}{attr_s}>{kids[0][1]}</{tag}>')
            return
        self.lines.append(f'{pad}<{tag}{attr_s}>')
        for kind, val in kids:
            if kind == 'text':
                self.lines.append(f'{pad}  {val}')
            else:
                self.emit(val, depth + 1, node)
        self.lines.append(f'{pad}</{tag}>')

    def children_tokens(self, node):
        """Turn child nodes into ('text', jsx) / ('node', Node) tokens, keeping meaningful spaces."""
        layout_parent = re.search(r'\b(flex|grid|inline-flex)\b', node.attrs.get('class', '')) is not None
        raw = node.children
        tokens = []
        for i, c in enumerate(raw):
            if isinstance(c, (Node, tuple)):
                if isinstance(c, Node) and c.tag == 'option' and 'selected' in c.attrs:
                    pass
                tokens.append(('node', c))
                continue
            text = re.sub(r'\s+', ' ', c)
            if node.tag in ('pre', 'textarea'):
                text = c
            if not text.strip():
                prev_n = raw[i - 1] if i > 0 else None
                next_n = raw[i + 1] if i + 1 < len(raw) else None
                if (not layout_parent and isinstance(prev_n, Node) and isinstance(next_n, Node)
                        and prev_n.tag in INLINE and next_n.tag in INLINE):
                    tokens.append(('text', "{' '}"))
                continue
            lead = text[0] == ' ' and i > 0 and not layout_parent
            trail = text[-1] == ' ' and i + 1 < len(raw) and not layout_parent
            body = to_rand(text.strip())
            if re.search(r'[{}<>]', body):
                body = '{' + jsx_string(body) + '}'
            if lead:
                body = "{' '}" + body
            if trail:
                body = body + "{' '}"
            tokens.append(('text', body))
        if node.tag == 'textarea':
            return []
        return tokens

    def convert_attrs(self, node):
        out = []
        a = dict(node.attrs)
        tag = node.tag
        if tag == 'textarea':
            content = ''.join(c for c in node.children if isinstance(c, str)).strip()
            if content:
                a['defaultValue'] = content
        if tag == 'select':
            sel = [o for o in find_all(node, lambda n: n.tag == 'option') if 'selected' in o.attrs]
            if sel:
                a['defaultValue'] = sel[0].attrs.get('value', text_of(sel[0]).strip())
        for k, v in a.items():
            if k.startswith(DROP_ATTR_PREFIX) or k in ('href',) and tag != 'a':
                continue
            if tag == 'option' and k == 'selected':
                continue
            if k == 'href':
                out.append(f'href={jsx_string(v or "#")}')
                continue
            if k == 'style':
                out.append(f'style={style_obj(v or "")}')
                continue
            if tag == 'img' and k == 'src':
                orig = node.attrs.get('data-stitch-original-src', '')
                name = os.path.basename(orig.split('===')[-1]) if orig else 'placeholder.jpg'
                if name.startswith('whatsapp-image'):
                    name = 'martify-logo.jpg'
                out.append(f'src={jsx_string("/images/" + name)}')
                if name not in ('martify-logo.jpg', 'hero_marketplace.jpg'):
                    out.append('loading="lazy"')
                    out.append('decoding="async"')
                continue
            if tag in ('input',) and k == 'value' and a.get('type') not in ('submit', 'button', 'radio', 'checkbox', 'hidden'):
                out.append(f'defaultValue={jsx_string(html.unescape(v or ""))}')
                continue
            if tag == 'input' and k == 'checked':
                out.append('defaultChecked')
                continue
            name = ATTR_MAP.get(k, k)
            if name.startswith('on'):  # inline handlers from the export are dropped
                continue
            if v is None:
                out.append(name if name in BOOL_ATTRS or name.startswith('aria-') is False else f'{name}="true"')
                continue
            v = to_rand(html.unescape(v)) if name in ('placeholder', 'aria-label', 'title', 'alt', 'defaultValue') else html.unescape(v)
            out.append(f'{name}={jsx_string(v)}')
        return out


# ------------------------------------------------------------------------- pages
def is_nav_aside(n):
    if n.tag != 'aside':
        return False
    navs = find_all(n, lambda x: x.tag == 'nav')
    links = find_all(n, lambda x: x.tag == 'a')
    return bool(navs) and len(links) >= 2


TITLES = {}


def load_titles(src_dir):
    index = os.path.join(os.path.dirname(os.path.abspath(src_dir.rstrip('/'))), 'index.json')
    if os.path.exists(index):
        for slug, title, _h in json.load(open(index)):
            TITLES[slug] = title


def convert(slug, src_dir):
    raw = open(os.path.join(src_dir, slug + '.html'), encoding='utf-8').read()
    b = Builder()
    b.feed(raw)
    body = find_all(b.root, lambda n: n.tag == 'body')[0]
    title = TITLES.get(slug, slug)
    mains = find_all(body, lambda n: n.tag == 'main')
    main = mains[0]
    group = ROUTES[slug][0]
    if group in ('account', 'vendor', 'admin', 'warehouse', 'dc', 'retail', 'delivery'):
        asides = find_all(main, is_nav_aside)
        if asides:
            asides[0].is_sidebar = True
    # Extra top-level nodes outside header/main/footer (e.g. modals) are kept after main.
    shell = main.parent
    extras = [c for c in shell.children if isinstance(c, Node) and c is not main and c.tag not in ('header', 'footer', 'script', 'style')]
    em = Emitter(slug)
    depth = 3 if extras else 2
    em.emit(main, depth)
    for x in extras:
        em.emit(x, depth)
    name = ROUTES[slug][2]
    imports = []
    if em.uses_link:
        imports.append("import { Link } from 'react-router-dom';")
    imports.append("import usePageTitle from '../../hooks/usePageTitle';")
    if em.uses_sidebar:
        imports.append("import PortalSidebar from '../../components/layout/PortalSidebar';")
    if em.uses_prevent:
        imports.append("import { preventSubmit } from '../../utils/forms';")
    page_title = title.split('—', 1)[-1].strip() if '—' in title else title
    body_jsx = '\n'.join(em.lines)
    wrap_open, wrap_close = ('    <>', '    </>') if extras else ('', '')
    code = f"""/**
 * {name}: generated from the Stitch screen "{title}".
 *
 * Layout chrome (header, footer, navigation sidebar) comes from the route's layout.
 * TODO: Replace the static design content below with data from src/services/apiStubs.js.
 */
{chr(10).join(imports)}

export default function {name}() {{
  usePageTitle({jsx_string(page_title)});
  return (
{wrap_open + chr(10) if wrap_open else ''}{body_jsx}
{wrap_close + chr(10) if wrap_close else ''}  );
}}
"""
    return name, code, len(extras)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    src_dir = sys.argv[1]
    force = '--force' in sys.argv
    load_titles(src_dir)
    only = None
    if '--only' in sys.argv:
        only = set(sys.argv[sys.argv.index('--only') + 1].split(','))
    written = skipped = 0
    manifest = []
    for slug, (group, path, name) in ROUTES.items():
        rel = f'pages/{GROUP_DIR[group]}/{name}.jsx'
        manifest.append({'slug': slug, 'group': group, 'path': path, 'name': name, 'file': rel})
        if only and slug not in only:
            continue
        out = os.path.join(ROOT, 'src', rel)
        if os.path.exists(out) and not force:
            skipped += 1
            continue
        name, code, extras = convert(slug, src_dir)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, 'w', encoding='utf-8').write(code)
        written += 1
        if extras:
            print(f'  note: {slug} has {extras} element(s) outside <main>')
    lines = ['/**', ' * Route manifest: one entry per Stitch screen. Generated by scripts/stitch_to_jsx.py.', ' * group decides which layout wraps the page (see src/app/router.jsx).', ' */', "import { lazy } from 'react';", '', 'export const routeManifest = [']
    for m in manifest:
        lines.append(f"  {{ path: {jsx_string(m['path'])}, group: {jsx_string(m['group'])}, slug: {jsx_string(m['slug'])}, Component: lazy(() => import('../{m['file']}')) }},")
    lines.append('];')
    open(os.path.join(ROOT, 'src/app/routeManifest.js'), 'w').write('\n'.join(lines) + '\n')
    print(f'written {written}, skipped {skipped} (already exist)')


if __name__ == '__main__':
    main()
