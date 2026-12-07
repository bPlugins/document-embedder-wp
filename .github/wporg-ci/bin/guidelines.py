#!/usr/bin/env python3
"""WordPress.org guideline checks on the built plugin that need more than a regex.
Prints "level|rule|file|line|message" lines for wporg-check.sh. Standard library only.

    python3 -I guidelines.py --build <dir> --repo <dir> --slug <slug> [--hosts <file>] [--offline] [--skip rule,rule]

hosts         every outside host in the shipped code is described in readme.txt (guidelines 6, 7, 8, 9)
libraries     bundled libraries: GPL-compatible, maintained, current, not a copy of one WordPress ships (1, 8, 13)
minified      every minified or built file has human-readable source (4)
missing-files files the PHP requires or enqueues are in the zip (16; an activation fatal on review)
readme-extra  Tags, Tested up to, Contributors, a changelog entry for this version, Terms and Privacy links (12, 15)
css           CSS that hides other plugins' notices (11) or loads remote files (8)
core-bundle   a copy of React, ReactDOM or jQuery compiled into a plugin bundle (13)
script-translations  every script the PHP enqueues that uses wp-i18n has wp_set_script_translations() (i18n)
header-name   Plugin Name header matches the readme === Name ===; Plugin URI and Author URI differ (readme and headers)
trademark     the plugin name and slug don't start with another brand; tags don't name one (12, 17)
blocks        block.json is valid, namespaced with the plugin, titled apart from core blocks; Block Directory rules (Part 2)
online        Tested up to is the current WordPress; every contributor has a WordPress.org profile (readme)
composer-dev  vendor/ holds production packages only (zip contents)
svn-assets    banners, icons and screenshots belong in SVN /assets/, not in the zip (SVN)
"""
import argparse, json, os, re, sys, urllib.error, urllib.parse, urllib.request

CODE_EXT = ('.php', '.js', '.mjs', '.css', '.html', '.json', '.svg', '.txt')
SKIP_DIRS = {'node_modules', '.git', 'freemius'}   # the Freemius SDK is reviewed by wp.org as it is
# Hosts that appear as links, namespaces or error-decoder URLs and are never requested.
NEVER_REQUESTED = {
    'www.w3.org', 'w3.org', 'schemas.wp.org', 'schema.org', 'json-schema.org', 'ns.adobe.com', 'purl.org',
    'localhost', 'example.com', 'example.org', 'www.example.com', 'wordpress.org', 'w.org', 'api.wordpress.org',
    'developer.wordpress.org', 'make.wordpress.org', 'gnu.org', 'www.gnu.org', 'opensource.org', 'creativecommons.org',
    'github.com', 'raw.githubusercontent.com', 'gist.github.com', 'developer.mozilla.org', 'react.dev', 'reactjs.org',
    'fb.me', 'babeljs.io', 'npmjs.com', 'www.npmjs.com', 'tc39.es', 'mths.be', 'feross.org', 'jquery.com',
    'jquery.org', 'sizzlejs.com', 'underscorejs.org', 'lodash.com', 'mozilla.org', 'www.mozilla.org',
    'reactrouter.com', 'redux.js.org', 'immerjs.github.io', 'mui.com', 'tanstack.com', 'emotion.sh', 'swiperjs.com',
    # Profile and share links in dashboards; their APIs and SDKs (graph.facebook.com, connect.facebook.net…) still count.
    'facebook.com', 'www.facebook.com', 'twitter.com', 'x.com', 'linkedin.com', 'www.linkedin.com',
    'instagram.com', 'www.instagram.com', 'youtube.com', 'www.youtube.com', 'youtu.be', 'pinterest.com', 'www.pinterest.com',
    'html.spec.whatwg.org', 'xmlns.com', 'ogp.me', 'goo.gl', 'bit.ly', 'stackoverflow.com', 'en.wikipedia.org',
    'www.iana.org', 'tools.ietf.org', 'datatracker.ietf.org', 'momentjs.com', 'getbootstrap.com', 'fontawesome.com',
    'getcomposer.org', 'packagist.org', 'php-fig.org', 'www.php-fig.org', 'apache.org', 'www.apache.org', 'xfa.org',
    'www.xfa.org', 'mozilla.github.io', 'regex101.com', 'browsehappy.com', 'tidelift.com', 'semver.org', 'spdx.org',
}
URL_RE = re.compile(r'(?:https?|wss?):\\?/\\?/([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})(?![a-z0-9-])([^\s"\'`)<>]{0,60})', re.I)
# Share links send the page to the service: wp.org asked for them under External Services (WhatsApp, LinkedIn…).
SHARE_RE = re.compile(r'/(sharer|share|sharing|shareArticle|intent/tweet|pin/create|send|submit)\b', re.I)
# Comments hold licence, author and documentation links, never requests.
COMMENTS_RE = re.compile(r'/\*.*?\*/|<!--.*?-->|%3C!--.*?--%3E|^\s*(//|#|\*).*$', re.S | re.M | re.I)

# WordPress ships these; a plugin enqueues the core handle instead of bundling a copy (guideline 13).
CORE_LIBS = {
    r'jquery(-\d[\d.]*)?(\.min)?\.js': 'jquery', r'jquery-ui(\.custom)?(\.min)?\.js': 'jquery-ui-*',
    r'jquery[.-]migrate(\.min)?\.js': 'jquery-migrate', r'react(\.production)?(\.min)?\.js': 'react',
    r'react-dom(\.production)?(\.min)?\.js': 'react-dom', r'moment(\.min)?\.js': 'moment',
    r'underscore(-min|\.min)?\.js': 'underscore', r'backbone(-min|\.min)?\.js': 'backbone',
    r'lodash(\.min)?\.js': 'lodash', r'imagesloaded(\.pkgd)?(\.min)?\.js': 'imagesloaded',
    r'masonry(\.pkgd)?(\.min)?\.js': 'masonry', r'clipboard(\.min)?\.js': 'clipboard',
    r'hoverintent(\.min)?\.js': 'hoverIntent', r'jquery\.form(\.min)?\.js': 'jquery-form',
    r'mediaelement(-and-player)?(\.min)?\.js': 'mediaelement', r'plupload(\.full)?(\.min)?\.js': 'plupload',
    r'tinymce(\.min)?\.js': 'wp-tinymce', r'thickbox\.js': 'thickbox', r'jquery\.color(\.min)?\.js': 'jquery-color',
    r'codemirror(\.min)?\.js': 'wp-codemirror (wp_enqueue_code_editor)', r'regenerator-runtime(\.min)?\.js': 'regenerator-runtime',
    r'(class-)?simplepie(\.php|\.inc)': 'SimplePie (fetch_feed())', r'(class\.)?phpmailer\.php': 'PHPMailer (wp_mail())',
    r'class-phpass\.php|passwordhash\.php': 'PHPass (wp_hash_password())',
}
# name pattern in a banner or file name -> (npm package for the latest version, problem or None)
LIBS = [
    (r'greensock|gsap', 'gsap', 'GSAP is not GPL-compatible (its "standard no-charge" licence restricts use); wp.org rejects it'),
    (r'fancyapps|fancybox', '@fancyapps/ui', 'Fancybox 4 and 5 are not GPL-compatible (commercial licence); use a GPL lightbox such as GLightbox or PhotoSwipe'),
    (r'highcharts', 'highcharts', 'Highcharts is not GPL-compatible (commercial licence)'),
    (r'magnific[ -]?popup', None, 'Magnific Popup is no longer maintained; wp.org asks for maintained libraries'),
    (r'owl\.?carousel', None, 'Owl Carousel is no longer maintained'),
    (r'slick(-carousel)?[ .]', None, 'Slick is no longer maintained (last release 2017)'),
    (r'tiny-slider', None, 'tiny-slider is no longer maintained'),
    (r'prettyphoto', None, 'prettyPhoto is unmaintained and has known XSS issues'),
    (r'colorbox', None, 'Colorbox is no longer maintained'),
    (r'font ?awesome pro|fontawesome-pro', None, 'Font Awesome Pro is not GPL-compatible (commercial licence); bundle Font Awesome Free or use Dashicons'),
    (r'font ?awesome', '@fortawesome/fontawesome-free', None),
    (r'sweetalert2', 'sweetalert2', None),
    (r'swiper', 'swiper', None), (r'chart\.js', 'chart.js', None), (r'\bplyr\b', 'plyr', None),
    (r'bootstrap', 'bootstrap', None), (r'highlight\.js', 'highlight.js', None), (r'select2', 'select2', None),
    (r'photoswipe', 'photoswipe', None), (r'glightbox', 'glightbox', None), (r'lightgallery', 'lightgallery', None),
    (r'video\.js', 'video.js', None), (r'hls\.js', 'hls.js', None), (r'dash\.js', 'dashjs', None),
    (r'leaflet', 'leaflet', None), (r'flatpickr', 'flatpickr', None), (r'dompurify', 'dompurify', None),
    (r'lottie', 'lottie-web', None), (r'isotope', 'isotope-layout', None), (r'splide', '@splidejs/splide', None),
    (r'tippy', 'tippy.js', None), (r'popper', '@popperjs/core', None), (r'three\.js|\bthree\b', 'three', None),
    (r'aos\b', 'aos', None), (r'animate\.css', 'animate.css', None),
]
BANNER_RE = re.compile(r'(?:/\*!?|//|@license|\*)\s*@?([A-Za-z][\w .@/-]{1,40}?)\s*(?:v|version[: ]*)?\s*(\d+\.\d+(?:\.\d+)?)\b', re.I)

out = []


def report(level, rule, file, line, msg):
    out.append(f'{level}|{rule}|{file}|{line}|{msg}')


def walk(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith('.')]
        for f in filenames:
            yield os.path.relpath(os.path.join(dirpath, f), root)


def read(path, limit=None):
    try:
        with open(path, encoding='utf-8', errors='replace') as fh:
            return fh.read(limit) if limit else fh.read()
    except OSError:
        return ''


def readme_text(build):
    return read(os.path.join(build, 'readme.txt'))


def section(readme, name):
    m = re.search(r'^==\s*' + name + r'\s*==\s*$(.*?)(?=^==\s|\Z)', readme, re.S | re.M | re.I)
    return m.group(1) if m else ''


def check_hosts(build, files, readme, allow_file):
    allowed = set(NEVER_REQUESTED)
    if allow_file and os.path.isfile(allow_file):
        for line in read(allow_file).splitlines():
            host = line.split('#')[0].strip().lower()
            if host:
                allowed.add(host)
    readme_l = readme.lower()
    seen = {}
    for rel in files:
        if not rel.endswith(CODE_EXT) or rel == 'readme.txt' or rel.endswith('.LICENSE.txt') or '/languages/' in '/' + rel:
            continue
        if rel.startswith('vendor/composer/') or '/vendor/composer/' in rel:
            continue
        text = read(os.path.join(build, rel))
        # Blank the comments out (keeping line numbers) so their links don't count.
        text = COMMENTS_RE.sub(lambda c: '\n' * c.group(0).count('\n'), text)
        for m in URL_RE.finditer(text):
            host = m.group(1).lower().rstrip('.')
            base = '.'.join(host.split('.')[-2:])
            social = base in ('facebook.com', 'twitter.com', 'x.com', 'linkedin.com', 'instagram.com', 'youtube.com', 'pinterest.com')
            share = bool(SHARE_RE.search(m.group(2) or '')) or host in ('api.whatsapp.com', 'wa.me', 'web.whatsapp.com')
            if not share and (host in allowed or (base in allowed and not social) or host.endswith('.wordpress.org') or (host.endswith('.w.org') and host != 'ps.w.org')):
                continue
            if host in readme_l or (base in readme_l and base not in ('google.com', 'googleapis.com', 'amazonaws.com')):
                continue
            if host not in seen:
                seen[host] = (rel, text.count('\n', 0, m.start()) + 1)
    for host, (rel, line) in sorted(seen.items()):
        report('error', 'undocumented-host', rel, line,
               f'{host} is in the shipped code but not in readme.txt. If the plugin contacts it, describe it under == External Services == '
               '(what is sent, when, Terms and Privacy links); if it is only a link that is never requested, list it in .github/wporg-hosts.txt')


def npm_latest(pkg, cache={}):
    if pkg in cache:
        return cache[pkg]
    try:
        with urllib.request.urlopen(f'https://registry.npmjs.org/{pkg.replace("/", "%2f")}/latest', timeout=10) as r:
            cache[pkg] = json.load(r).get('version')
    except Exception:
        cache[pkg] = None
    return cache[pkg]


def vtuple(v):
    return tuple(int(x) for x in re.findall(r'\d+', v)[:3]) + (0,) * (3 - len(re.findall(r'\d+', v)[:3]))


def check_libraries(build, files, readme, offline):
    third = (section(readme, 'Third[- ]Party Libraries') + section(readme, 'Credits')).lower()
    reported = set()
    unknown = set()
    for rel in files:
        base = os.path.basename(rel).lower()
        if re.search(r'(^|/)(fontawesome-pro|font-awesome-pro|fa-pro)(/|[.-])', rel.lower()):
            report('error', 'library-licence', rel, 1, 'Font Awesome Pro is not GPL-compatible (commercial licence); bundle Font Awesome Free or use Dashicons')
        # The plugin's own source and webpack entries share names with libraries (a Masonry component).
        own = rel.startswith(('src/', 'build/')) or '/src/' in rel
        for pat, handle in CORE_LIBS.items():
            if not own and re.fullmatch(pat, base):
                report('error', 'core-library', rel, 1, f'WordPress ships {handle}; enqueue the core handle instead of bundling {base}')
        if not rel.endswith(('.js', '.css', '.php', '.LICENSE.txt')):
            continue
        head = read(os.path.join(build, rel), 4000)
        if rel.endswith('.php') and 'codestar-framework' in rel and base == 'codestar-framework.php':
            m = re.search(r'Version:\s*([\d.]+)', head)
            if m and vtuple(m.group(1)) < (2, 3, 1):
                report('error', 'library-version', rel, 1, f'Codestar Framework {m.group(1)} is out of date (2.3.1); use the copy in bpl-codestar')
            continue
        if rel.endswith('.php'):
            continue
        text = head if not rel.endswith('.LICENSE.txt') else read(os.path.join(build, rel))
        for m in BANNER_RE.finditer(text):
            name, version = m.group(1).strip().lower(), m.group(2)
            for pat, pkg, problem in LIBS:
                if not re.search(pat, name + ' '):
                    continue
                key = (pkg or pat, version)
                if key in reported:
                    break
                reported.add(key)
                if problem:
                    report('error', 'library-licence', rel, 1, f'{m.group(1).strip()} {version}: {problem}')
                    break
                if pkg == 'sweetalert2' and (11, 4, 9) <= vtuple(version) <= (11, 22, 3):
                    report('error', 'library-version', rel, 1, f'SweetAlert2 {version} makes remote calls without consent (11.4.9 to 11.22.3); update it')
                if pkg == '@fortawesome/fontawesome-free' and vtuple(version)[0] < 6:
                    report('error', 'library-version', rel, 1, f'Font Awesome {version} is out of date; bundle Font Awesome 6 or 7 locally')
                    break
                latest = None if offline or not pkg else npm_latest(pkg)
                if latest and vtuple(version) < vtuple(latest):
                    level = 'error' if vtuple(version)[0] < vtuple(latest)[0] else 'warning'
                    report(level, 'library-version', rel, 1, f'{m.group(1).strip()} {version} is out of date (latest {latest}); update it and its readme entry')
                if third and not re.search(pat, third):
                    report('warning', 'library-readme', rel, 1, f'{m.group(1).strip()} {version} is bundled but not listed under == Third-Party Libraries ==')
                break
            else:
                # A library the list doesn't know: look its name up on npm and warn on a newer major version.
                if own or offline or len(unknown) >= 30:
                    continue
                pkg = re.sub(r'[^a-z0-9.-]+', '-', name).strip('-.')
                if not pkg or len(pkg) < 3 or (pkg, version) in reported or pkg in unknown:
                    continue
                unknown.add(pkg)
                reported.add((pkg, version))
                latest = npm_latest(pkg)
                if latest and vtuple(latest)[0] > vtuple(version)[0]:
                    report('warning', 'library-version', rel, 1, f'{m.group(1).strip()} {version} looks out of date (npm "{pkg}" is at {latest}); update it or confirm it is a different library')


def is_minified(text):
    lines = text.splitlines() or ['']
    return len(text) > 3000 and len(text) / max(len(lines), 1) > 500


def check_minified(build, repo, files, readme):
    third = (section(readme, 'Third[- ]Party Libraries') + section(readme, 'Source Code') + section(readme, 'Credits')).lower()
    shipped = set(files)
    for rel in files:
        if not rel.endswith(('.js', '.css')) or rel.endswith('.LICENSE.txt'):
            continue
        parts = rel.split('/')
        # build/ output: its source is src/ in the public repository the readme names (source-tag rule).
        if 'build' in parts:
            idx = parts.index('build')
            root = '/'.join(parts[:idx])
            src = os.path.join(root, 'src') if root else 'src'
            if not (os.path.isdir(os.path.join(repo, src)) or any(f.startswith(src + '/') for f in shipped)):
                report('error', 'minified', rel, 1, f'{"/".join(parts[:idx + 1])}/ ships without its source ({src}/ is not in the repository or the zip)')
            continue
        text = read(os.path.join(build, rel))
        if not (rel.endswith(('.min.js', '.min.css')) or is_minified(text)):
            continue
        plain = re.sub(r'\.min\.(js|css)$', r'.\1', rel)
        if plain != rel and plain in shipped:
            continue
        name = re.sub(r'(\.min)?\.(js|css)$', '', os.path.basename(rel)).lower()
        stem = re.split(r'[.-]', name)[0]
        if stem and len(stem) > 2 and stem in third:
            if not re.match(r'\s*(/\*|//)', text[:200]):
                report('warning', 'minified', rel, 1, 'Bundled minified file has no header comment (library name, version, licence, source link)')
            continue
        report('error', 'minified', rel, 1, 'Minified file with no readable source in the zip and no entry under == Third-Party Libraries == (name, version, source link)')


def check_missing_files(build, files):
    shipped = set(files)
    consts_path, consts_url = {}, {}
    php = [f for f in files if f.endswith('.php')]
    texts = {f: read(os.path.join(build, f)) for f in php}
    for rel, text in texts.items():
        d = os.path.dirname(rel)
        for m in re.finditer(r"define\(\s*['\"](\w+)['\"]\s*,\s*(plugin_dir_path\(\s*__FILE__\s*\)|__DIR__\s*\.\s*['\"]/?['\"]|dirname\(\s*__FILE__\s*\)\s*\.\s*['\"]/?['\"]|plugin_dir_url\(\s*__FILE__\s*\)|plugins_url\(\s*['\"]/?['\"]\s*,\s*__FILE__\s*\))", text):
            (consts_url if 'url' in m.group(2) else consts_path)[m.group(1)] = d
    req = re.compile(r"(?:require|include)(?:_once)?\s*\(?\s*(?:(__DIR__|dirname\(\s*__FILE__\s*\)|plugin_dir_path\(\s*__FILE__\s*\))|([A-Z][A-Z0-9_]+))\s*\.\s*['\"]([^'\"$]+\.php)['\"]")
    url = re.compile(r"(?:(plugin_dir_url\(\s*__FILE__\s*\))|([A-Z][A-Z0-9_]+))\s*\.\s*['\"]([^'\"$?]+\.(?:js|css))['\"]")
    for rel, text in texts.items():
        d = os.path.dirname(rel)
        for m in req.finditer(text):
            base = d if m.group(1) else consts_path.get(m.group(2))
            if base is None:
                continue
            target = os.path.normpath(os.path.join(base, m.group(3).lstrip('/')))
            if target not in shipped:
                report('error', 'missing-files', rel, text.count('\n', 0, m.start()) + 1, f'Requires {target}, which is not in the zip (activation fatal)')
        for m in url.finditer(text):
            base = d if m.group(1) else consts_url.get(m.group(2))
            if base is None:
                continue
            target = os.path.normpath(os.path.join(base, m.group(3).lstrip('/')))
            if target not in shipped:
                report('error', 'missing-files', rel, text.count('\n', 0, m.start()) + 1, f'Enqueues {target}, which is not in the zip (404 on every page that loads it)')


def check_readme_extra(build, readme, main_file):
    def field(name):
        m = re.search(r'^\s*' + name + r'\s*:\s*(.+)$', readme, re.M | re.I)
        return m.group(1).strip() if m else ''
    tags = [t for t in re.split(r'\s*,\s*', field('Tags')) if t]
    if len(tags) > 5:
        report('error', 'readme-extra', 'readme.txt', 1, f'{len(tags)} tags; wp.org uses only the first 5, and more reads as keyword stuffing (guideline 12)')
    for name in ('Tested up to', 'Contributors', 'License'):
        if not field(name):
            report('error', 'readme-extra', 'readme.txt', 1, f'readme.txt header has no {name}')
    version = ''
    m = re.search(r'^[\s*#@]*Version:\s*([^\s]+)', read(os.path.join(build, main_file)), re.M | re.I)
    if m:
        version = m.group(1)
    log = section(readme, 'Changelog')
    if version and log and not re.search(r'^=+\s*v?' + re.escape(version) + r'\b', log, re.M):
        report('warning', 'readme-extra', 'readme.txt', 1, f'== Changelog == has no entry for {version}')
    head = re.search(r'^[\s*#@]*License:\s*(.*)$', read(os.path.join(build, main_file)), re.M | re.I)
    lic = field('License') + ' ' + (head.group(1) if head else '')
    if lic.strip() and not re.search(r'GPL|GNU General Public|MIT|Apache|BSD|MPL|LGPL|Expat|ISC|Public Domain|CC0', lic, re.I):
        report('error', 'readme-extra', 'readme.txt', 1, f'Licence "{lic.strip()}" is not GPL-compatible (guideline 1)')
    header = read(os.path.join(build, main_file))
    hl = re.search(r'^[\s*#@]*License:\s*(.+)$', header, re.M | re.I)
    norm = lambda v: re.sub(r'[^a-z0-9]', '', v.lower().replace('version', 'v').replace('gnu general public license', 'gpl').replace('or later', '+').replace('orlater', '+'))
    if hl and field('License') and norm(hl.group(1)) != norm(field('License')):
        report('warning', 'readme-extra', 'readme.txt', 1, f'License differs: readme "{field("License")}", header "{hl.group(1).strip()}"')
    if not field('License URI'):
        report('warning', 'readme-extra', 'readme.txt', 1, 'readme.txt header has no License URI')
    if re.search(r'^[\s*#@]*Update URI:\s*(?!https?://(www\.)?wordpress\.org|w\.org)\S', header, re.M | re.I):
        report('error', 'self-updater', main_file, 1, 'Update URI header points away from WordPress.org, so wp.org updates stop (Guideline 8)')
    m = re.search(r'^===.*===\s*\n(?:[^\n]*:[^\n]*\n)+\s*\n([^\n=]+)', readme)
    if m and len(m.group(1).strip()) > 150:
        report('error', 'readme-extra', 'readme.txt', 1, f'Short description is {len(m.group(1).strip())} characters; wp.org cuts it at 150')
    services = section(readme, 'External Services')
    if services.strip() and not re.match(r'\s*(none|this plugin does not)', services, re.I):
        if not re.search(r'privacy', services, re.I) or not re.search(r'terms', services, re.I):
            report('error', 'readme-extra', 'readme.txt', 1, '== External Services == must link each service\'s Terms of Use and Privacy Policy')


def check_css(build, files):
    # A bare .notice in a selector list (not scoped under the plugin's own element) hides every plugin's notices.
    hide = re.compile(r'(^|[},])\s*((div|body)?\.(notice|update-nag|updated|error|notice-(warning|error|info|success))\b(?![-\w])[^{},\s>+~]*)\s*[,{][^{}]*?\{?[^{}]*display\s*:\s*none', re.I)
    remote = re.compile(r'(@import\s+(url\()?["\']?https?://|url\(\s*["\']?(https?:)?//)[^)"\']+', re.I)
    for rel in files:
        if not rel.endswith('.css'):
            continue
        text = read(os.path.join(build, rel))
        for m in hide.finditer(text):
            report('error', 'hide-notices', rel, text.count('\n', 0, m.start()) + 1, 'CSS hides admin notices (other plugins\' notices too); scope it to the plugin\'s own elements')
            break
        for m in remote.finditer(text):
            report('error', 'cdn', rel, text.count('\n', 0, m.start()) + 1, f'CSS loads a remote file: {m.group(0)[:120]}')


# Markers only a full copy of the library carries (its error decoder or banner), never a reference to the core handle.
CORE_BUNDLE_MARKERS = [
    (re.compile(r'react\.dev/errors/|reactjs\.org/docs/error-decoder\.html'), 'React or ReactDOM', "'react' / 'react-dom' (wp-element)"),
    (re.compile(r'/\*!\s*jQuery v\d|jquery\.org/license\s*\*/'), 'jQuery', "'jquery'"),
]


def check_core_bundle(build, files):
    for rel in files:
        if not rel.endswith(('.js', '.mjs')):
            continue
        text = read(os.path.join(build, rel))
        for marker, name, handle in CORE_BUNDLE_MARKERS:
            m = marker.search(text)
            if m:
                report('error', 'core-library', rel, text.count('\n', 0, m.start()) + 1,
                       f'Bundles its own copy of {name}; WordPress ships it: mark it external (@wordpress/scripts does) and depend on {handle}')


def check_script_translations(build, files):
    php = {f: read(os.path.join(build, f)) for f in files if f.endswith('.php')}
    every = '\n'.join(php.values())
    enqueue = re.compile(r"wp_(?:enqueue|register)_script\(\s*['\"]([\w.-]+)['\"]\s*,\s*[^;]*?['\"]/?([\w./-]+?)\.js['\"]")
    seen = set()
    for rel, text in php.items():
        for m in enqueue.finditer(text):
            handle, path = m.group(1), m.group(2)
            if handle in seen:
                continue
            seen.add(handle)
            js = next((f for f in files if f.endswith(path + '.js')), None)
            if not js:
                continue
            asset = read(os.path.join(build, js[:-3] + '.asset.php'))
            uses_i18n = "'wp-i18n'" in asset or '"wp-i18n"' in asset or (not asset and re.search(r'\bwp\.i18n\b', read(os.path.join(build, js))))
            if not uses_i18n:
                continue
            if not re.search(r"wp_set_script_translations\(\s*['\"]" + re.escape(handle) + r"['\"]", every):
                report('error', 'script-translations', rel, text.count('\n', 0, m.start()) + 1,
                       f"Script '{handle}' ({js}) uses wp-i18n but has no wp_set_script_translations( '{handle}', ... ): its strings are never translated")


def check_header_name(build, readme, main_file):
    header = read(os.path.join(build, main_file))
    def head(name):
        m = re.search(r'^[\s*#@]*' + name + r':\s*(.+?)\s*(\*/)?$', header, re.M | re.I)
        return m.group(1).strip() if m else ''
    title = re.search(r'^===\s*(.+?)\s*===', readme, re.M)
    name = head('Plugin Name')
    if title and name and title.group(1).strip().lower() != name.lower():
        report('error', 'header-name', 'readme.txt', 1, f'Readme name "{title.group(1).strip()}" differs from the Plugin Name header "{name}"')
    puri, auri = head('Plugin URI').rstrip('/'), head('Author URI').rstrip('/')
    if puri and auri and puri.lower() == auri.lower():
        report('warning', 'header-name', main_file, 1, f'Plugin URI and Author URI are the same ({puri}); wp.org asks for the plugin\'s own page and the author\'s page')



BRANDS = ['WordPress', 'WooCommerce', 'Woo', 'Elementor', 'Gutenberg', 'Google', 'WhatsApp', 'Facebook', 'Instagram',
          'YouTube', 'Twitter', 'TikTok', 'Pinterest', 'LinkedIn', 'Telegram', 'Slack', 'Zoom', 'Vimeo', 'Spotify',
          'Dropbox', 'Amazon', 'Apple', 'Microsoft', 'OpenAI', 'ChatGPT', 'PayPal', 'Stripe', 'Mailchimp', 'Divi',
          'Yoast', 'Jetpack', 'WPForms', 'Contact Form 7', 'ACF', 'Advanced Custom Fields', 'Gravity Forms', 'WPML',
          'Beaver Builder', 'Oxygen', 'Bricks', 'Gmail', 'Outlook', 'Shopify', 'Canva', 'Figma', 'Discord']


def brands():
    extra = [b.strip() for b in os.environ.get('WPORG_TRADEMARKS', '').split('|') if b.strip()]
    return BRANDS + extra


def plugin_name(build, main_file):
    m = re.search(r'^[\s*#@]*Plugin Name:\s*(.+?)\s*(\*/)?$', read(os.path.join(build, main_file)), re.M | re.I)
    return m.group(1).strip() if m else ''


def starts_with_brand(text):
    t = re.sub(r'[-_]+', ' ', text).strip().lower()
    for b in brands():
        if re.match(re.escape(b.lower()) + r'(\b|$)', t):
            return b
    return None


def check_trademark(build, readme, main_file, slug):
    title = re.search(r'^===\s*(.+?)\s*===', readme, re.M)
    names = [('Plugin Name header', plugin_name(build, main_file), main_file),
             ('readme name', title.group(1).strip() if title else '', 'readme.txt'),
             ('slug', slug, main_file)]
    for label, value, where in names:
        if not value:
            continue
        b = starts_with_brand(value)
        if b:
            report('error', 'trademark', where, 1, f'The {label} "{value}" starts with the trademark {b}; use the "X for {b}" form (Guideline 17)')
        elif label != 'slug' and re.search(r'\bwordpress\b', value, re.I):
            report('warning', 'trademark', where, 1, f'The {label} "{value}" uses "WordPress": nothing may imply the plugin is official or endorsed (Guideline 17)')
    # Tags that name another brand (Guideline 12), unless the plugin integrates with it.
    m = re.search(r'^\s*Tags\s*:\s*(.+)$', readme, re.M | re.I)
    if not m:
        return
    allowed = [x.strip().lower() for x in os.environ.get('WPORG_INTEGRATIONS', '').split('|') if x.strip()]
    name_l = (plugin_name(build, main_file) + ' ' + (title.group(1) if title else '')).lower()
    for tag in [t.strip() for t in m.group(1).split(',') if t.strip()]:
        tl = tag.lower()
        for b in brands():
            bl = b.lower()
            if bl == 'wordpress' or not re.search(r'(^|\b)' + re.escape(bl) + r'(\b|$)', tl):
                continue
            if bl in allowed or tl in allowed or re.search(r'\b' + re.escape(bl) + r'\b', name_l):
                continue
            report('warning', 'competitor-tag', 'readme.txt', 1, f'Tag "{tag}" names {b}: allowed only for an integration with it (add it to INTEGRATIONS in .github/wporg-ci.conf), never as a keyword (Guideline 12)')
            break


CORE_TITLES = {'paragraph', 'heading', 'image', 'gallery', 'list', 'quote', 'audio', 'video', 'file', 'button', 'buttons',
               'columns', 'column', 'group', 'cover', 'embed', 'table', 'search', 'navigation', 'separator', 'spacer',
               'code', 'html', 'custom html', 'shortcode', 'media & text', 'pullquote', 'details', 'calendar', 'archives',
               'categories', 'latest posts', 'latest comments', 'social icons', 'site logo', 'site title', 'query loop',
               'post title', 'post content', 'image block', 'video block', 'audio block', 'gallery block'}


def check_blocks(build, files, slug, text_domain):
    prefixes = [x.strip().lower() for x in os.environ.get('WPORG_PREFIXES', '').split() if x.strip()]
    extra = [x.strip().lower() for x in os.environ.get('WPORG_BLOCK_NAMESPACES', '').split() if x.strip()]
    allowed = {slug, slug.replace('-', ''), *prefixes, *extra}
    directory = os.environ.get('WPORG_BLOCK_DIRECTORY', 'false') == 'true'
    top = []
    for rel in files:
        if os.path.basename(rel) != 'block.json':
            continue
        try:
            data = json.loads(read(os.path.join(build, rel)))
        except ValueError as e:
            report('error', 'block-json', rel, 1, f'block.json is not valid JSON: {e}')
            continue
        name = data.get('name', '')
        if not re.fullmatch(r'[a-z][a-z0-9-]*/[a-z][a-z0-9-]*', name or ''):
            report('error', 'block-json', rel, 1, f'block.json "name" must be namespace/block-name in lowercase, found "{name}"')
            continue
        ns = name.split('/')[0]
        if ns in ('core', 'wordpress', 'wp') or starts_with_brand(ns):
            report('error', 'block-namespace', rel, 1, f'Block "{name}": the namespace "{ns}" belongs to WordPress or another brand; use the plugin slug or the author')
        elif ns not in allowed and not any(ns.startswith(a) for a in allowed if len(a) >= 4) and not (len(ns) >= 3 and (slug.startswith(ns) or slug.replace('-', '').startswith(ns))):
            report('warning', 'block-namespace', rel, 1, f'Block "{name}": namespace "{ns}" is neither the slug "{slug}" nor a prefix; add it to BLOCK_NAMESPACES if it is the author namespace')
        title = (data.get('title') or '').strip()
        if not title:
            report('error', 'block-json', rel, 1, f'Block "{name}" has no "title"')
        elif title.lower() in CORE_TITLES:
            report('warning', 'block-json', rel, 1, f'Block title "{title}" can be confused with the core block; say what it does ("PDF Viewer", "Countdown Timer")')
        if data.get('textdomain') != text_domain:
            report('error', 'block-json', rel, 1, f'Block "{name}": "textdomain" is "{data.get("textdomain", "")}", needs "{text_domain}" (its title and description are not translated otherwise)')
        if not (data.get('editorScript') or data.get('script')):
            report('warning', 'block-json', rel, 1, f'Block "{name}" has no "editorScript" or "script" in block.json (register its editor script from block.json)')
        if not data.get('parent') and not data.get('ancestor'):
            top.append(rel)
        if directory and not (data.get('style') or data.get('editorStyle')):
            report('error', 'block-directory', rel, 1, f'Block Directory: block "{name}" needs "style" or "editorStyle" in block.json')
    if directory and len(top) > 1:
        report('error', 'block-directory', top[1], 1, f'Block Directory plugins ship one top-level block; found {len(top)}: {", ".join(top[:4])}')


def fetch(url, timeout=15):
    req = urllib.request.Request(url, headers={'User-Agent': 'bpl-wporg-ci'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b''
    except Exception:
        return None, b''


def check_online(readme, offline):
    if offline:
        return
    m = re.search(r'^\s*Tested up to\s*:\s*(\S+)', readme, re.M | re.I)
    if m:
        tested = m.group(1).strip()
        if re.fullmatch(r'\d+\.\d+\.\d+', tested):
            report('warning', 'tested-up-to', 'readme.txt', 1, f'Tested up to "{tested}": give major.minor only ({".".join(tested.split(".")[:2])})')
        code, body = fetch('https://api.wordpress.org/core/version-check/1.7/')
        try:
            latest = json.loads(body)['offers'][0]['version'] if code == 200 else ''
        except (ValueError, KeyError, IndexError):
            latest = ''
        if not latest:
            report('warning', 'tested-up-to', 'readme.txt', 1, 'Could not reach api.wordpress.org to compare Tested up to with the current WordPress')
        elif vtuple(tested)[:2] < vtuple(latest)[:2]:
            report('error', 'tested-up-to', 'readme.txt', 1, f'Tested up to {tested} is older than the current WordPress {".".join(latest.split(".")[:2])}: test the plugin and raise it')
    m = re.search(r'^\s*Contributors\s*:\s*(.+)$', readme, re.M | re.I)
    for user in [u.strip() for u in (m.group(1).split(',') if m else []) if u.strip()]:
        code, _ = fetch(f'https://profiles.wordpress.org/{urllib.parse.quote(user)}/')
        if code == 404:
            report('error', 'contributors', 'readme.txt', 1, f'Contributor "{user}" has no WordPress.org profile (profiles.wordpress.org/{user}/ returns 404); list only real WordPress.org usernames')
        elif code != 200:
            report('warning', 'contributors', 'readme.txt', 1, f'Could not check the WordPress.org profile of "{user}" (HTTP {code})')


def check_composer_dev(build, files):
    for rel in files:
        if not rel.endswith('vendor/composer/installed.json'):
            continue
        try:
            data = json.loads(read(os.path.join(build, rel)))
        except ValueError:
            continue
        dev = data.get('dev-package-names', []) if isinstance(data, dict) else []
        if dev:
            report('error', 'composer-dev', rel, 1, f'vendor/ holds development packages ({", ".join(dev[:4])}): build with composer install --no-dev')


def check_svn_assets(build, files):
    pat = re.compile(r'(^|/)(banner-(772x250|1544x500)(-rtl)?\.(png|jpe?g)|icon-(128x128|256x256)\.(png|jpe?g|gif)|icon\.svg|screenshot-\d+\.(png|jpe?g|gif|webp))$', re.I)
    hits = [f for f in files if pat.search(f)]
    if hits:
        # An image the plugin's own code uses (a menu icon) is not a listing asset.
        code = '\n'.join(read(os.path.join(build, f)) for f in files if f.endswith(('.php', '.js', '.css', '.json')))
        hits = [f for f in hits if os.path.basename(f) not in code]
    if hits:
        report('warning', 'svn-assets', hits[0], 1, f'{len(hits)} WordPress.org listing image(s) in the zip ({", ".join(hits[:3])}); they belong in the SVN /assets/ folder, not in the plugin')


def check_upgrade_menu(build, files):
    red = r'(red|orange|#f00\b|#ff0000|#d63638|#dc3232|#e2401c|#ff[0-9a-f]{4}\b|#e[0-9a-f]{5}\b|rgb\(\s*2[0-5]\d\s*,\s*\d{1,2}\s*,)'
    rule = re.compile(r'([^{}]*(adminmenu|wp-submenu|toplevel_page|menu-top)[^{}]*(upgrade|pricing|go-?pro|premium|-pro\b|fs-submenu-item)[^{}]*)\{([^{}]*)\}', re.I)
    for rel in files:
        if not rel.endswith('.css'):
            continue
        text = read(os.path.join(build, rel))
        for m in rule.finditer(text):
            if re.search(r'(^|;|\s)(color|background(-color)?)\s*:\s*[^;]*' + red, m.group(4), re.I):
                report('warning', 'upgrade-menu-style', rel, text.count('\n', 0, m.start()) + 1,
                       'An Upgrade or Pro admin menu item is coloured red or orange, like an error (Guideline 11)')
                break


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--build', required=True)
    ap.add_argument('--repo', default='')
    ap.add_argument('--slug', required=True)
    ap.add_argument('--main', default='')
    ap.add_argument('--hosts', default='')
    ap.add_argument('--offline', action='store_true')
    ap.add_argument('--skip', default='')
    ap.add_argument('--text-domain', default='')
    a = ap.parse_args()
    skip = set(filter(None, a.skip.split(',')))
    files = sorted(walk(a.build))
    # Every shipped file, including the Freemius SDK, node_modules and dot folders that walk() leaves out.
    files_all = sorted(os.path.relpath(os.path.join(d, f), a.build) for d, _, fs in os.walk(a.build) for f in fs)
    readme = readme_text(a.build)
    main_file = a.main or f'{a.slug}.php'
    steps = [
        ('undocumented-host', lambda: check_hosts(a.build, files, readme, a.hosts)),
        ('libraries', lambda: check_libraries(a.build, files, readme, a.offline)),
        ('minified', lambda: check_minified(a.build, a.repo or a.build, files, readme)),
        ('missing-files', lambda: check_missing_files(a.build, files)),
        ('readme-extra', lambda: check_readme_extra(a.build, readme, main_file)),
        ('css', lambda: check_css(a.build, files)),
        ('core-library', lambda: check_core_bundle(a.build, files)),
        ('script-translations', lambda: check_script_translations(a.build, files)),
        ('header-name', lambda: check_header_name(a.build, readme, main_file)),
        ('trademark', lambda: check_trademark(a.build, readme, main_file, a.slug)),
        ('blocks', lambda: check_blocks(a.build, files_all, a.slug, a.text_domain or a.slug)),
        ('online', lambda: check_online(readme, a.offline)),
        ('composer-dev', lambda: check_composer_dev(a.build, files_all)),
        ('svn-assets', lambda: check_svn_assets(a.build, files_all)),
        ('upgrade-menu-style', lambda: check_upgrade_menu(a.build, files)),
    ]
    for name, fn in steps:
        if name not in skip:
            fn()
    for line in out:
        if line.split('|')[1] not in skip:
            print(line)


if __name__ == '__main__':
    main()
