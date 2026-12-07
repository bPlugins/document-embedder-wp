#!/usr/bin/env python3
"""Source rules that follow a callback into its function body. Prints "level|rule|file|line|message" lines
for source-check.sh. Standard library only; reads the PHP file list (NUL-separated) from stdin.

    git ls-files -z -- '*.php' | python3 -I source-rules.py [--skip rule,rule]

deactivation-data  a deactivation hook deletes options, meta, posts or tables (Data: never without asking)
privacy            personal data (IP addresses, emails) is stored, but no privacy-policy text or exporter/eraser
plugin-dir-write   files are written into the plugin folder (Uploads: use the uploads folder)
rate-limit         a wp_ajax_nopriv_ handler writes data with no rate limit or spam protection (Part 3)
"""
import argparse, os, re, sys

out = []


def report(level, rule, file, line, msg):
    out.append(f'{level}|{rule}|{file}|{line}|{msg}')


def strip_comments(text):
    # Keep line numbers: comments become blank lines of the same height.
    return re.sub(r'/\*.*?\*/|(?<![:"\'])//[^\n]*|^\s*#[^\n]*', lambda m: '\n' * m.group(0).count('\n'), text, flags=re.S | re.M)


def line_of(text, pos):
    return text.count('\n', 0, pos) + 1


def match_close(text, start, open_ch, close_ch):
    """Index after the bracket that closes text[start] (an open bracket), skipping quoted strings."""
    depth, i, n = 0, start, len(text)
    while i < n:
        c = text[i]
        if c in '"\'':
            q = c
            i += 1
            while i < n and text[i] != q:
                i += 2 if text[i] == '\\' else 1
        elif c == open_ch:
            depth += 1
        elif c == close_ch:
            depth -= 1
            if depth == 0:
                return i + 1
        i += 1
    return n


def split_args(text, open_paren):
    """The top-level arguments of the call whose '(' is at open_paren, and the index after its ')'."""
    end = match_close(text, open_paren, '(', ')')
    inner = text[open_paren + 1:end - 1]
    args, depth, cur, i = [], 0, '', 0
    while i < len(inner):
        c = inner[i]
        if c in '"\'':
            q, j = c, i + 1
            while j < len(inner) and inner[j] != q:
                j += 2 if inner[j] == '\\' else 1
            cur += inner[i:j + 1]
            i = j + 1
            continue
        if c in '([{':
            depth += 1
        elif c in ')]}':
            depth -= 1
        if c == ',' and depth == 0:
            args.append(cur.strip())
            cur = ''
        else:
            cur += c
        i += 1
    if cur.strip():
        args.append(cur.strip())
    return args, end


class Code:
    def __init__(self, files):
        self.texts = {}
        for f in files:
            try:
                with open(f, encoding='utf-8', errors='replace') as fh:
                    self.texts[f] = strip_comments(fh.read())
            except OSError:
                pass
        self.functions = {}  # name -> [(file, body)]
        for f, text in self.texts.items():
            for m in re.finditer(r'\bfunction\s+&?\s*(\w+)\s*\(', text):
                args_end = match_close(text, m.end() - 1, '(', ')')
                brace = text.find('{', args_end)
                semi = text.find(';', args_end)
                if brace < 0 or (0 <= semi < brace):
                    continue  # abstract or interface method
                body = text[brace:match_close(text, brace, '{', '}')]
                self.functions.setdefault(m.group(1).lower(), []).append((f, body))

    def callback_bodies(self, text, arg_start, depth=1):
        """Bodies of the callback written at text[arg_start:]: a closure, 'name', [obj, 'name'] or 'Class::name'.
        Follows the calls inside it one level (depth), so a handler that calls a helper is checked too."""
        arg = text[arg_start:arg_start + 400]
        bodies = []
        closure = re.match(r'\s*(static\s+)?function\s*\(', arg)
        if closure:
            p = arg_start + closure.end() - 1
            brace = text.find('{', match_close(text, p, '(', ')'))
            if brace >= 0:
                bodies.append(text[brace:match_close(text, brace, '{', '}')])
        else:
            m = re.match(r'\s*(?:array\s*\(|\[)\s*[^,\]\)]+,\s*[\'"](\w+)[\'"]', arg) or \
                re.match(r'\s*[\'"](?:[\w\\]+::)?(\w+)[\'"]', arg)
            if m:
                bodies += [b for _, b in self.functions.get(m.group(1).lower(), [])]
        if depth > 0:
            for body in list(bodies):
                for call in set(re.findall(r'(?:\$this->|self::|static::|\b)(\w+)\s*\(', body)):
                    for _, b in self.functions.get(call.lower(), []):
                        if b not in bodies:
                            bodies.append(b)
        return bodies


DELETES = re.compile(r'\b(delete_option|delete_site_option|delete_post_meta|delete_user_meta|delete_metadata|wp_delete_post|'
                     r'wp_delete_attachment|delete_transient)\s*\(|\bDROP\s+TABLE\b|\bTRUNCATE\b|\$wpdb->delete\s*\(', re.I)


def check_deactivation(code):
    for f, text in code.texts.items():
        for m in re.finditer(r'\bregister_deactivation_hook\s*\(', text):
            args, _ = split_args(text, m.end() - 1)
            if len(args) < 2:
                continue
            arg_start = text.find(args[1], m.end())
            for body in code.callback_bodies(text, arg_start):
                d = DELETES.search(body)
                if d and not re.search(r'delete_transient', d.group(0)):
                    report('error', 'deactivation-data', f, line_of(text, m.start()),
                           f'The deactivation hook deletes data ({d.group(0).strip()[:40]}): deactivating must keep settings and content; delete in uninstall.php, or only after the user agrees')
                    break


def check_privacy(code):
    signal = re.compile(r'\$_SERVER\s*\[\s*[\'"](REMOTE_ADDR|HTTP_X_FORWARDED_FOR|HTTP_CLIENT_IP|HTTP_X_REAL_IP)[\'"]|'
                        r'CREATE\s+TABLE[^;]*\b(email|ip|ip_address|user_ip)\b|'
                        r'\$wpdb->(insert|replace)\s*\([^;]*[\'"](email|user_email|ip|ip_address)[\'"]', re.I | re.S)
    handled = re.compile(r'wp_add_privacy_policy_content|wp_privacy_personal_data_(exporters|erasers)')
    first = None
    for f, text in code.texts.items():
        if handled.search(text):
            return
        if first is None:
            m = signal.search(text)
            if m:
                first = (f, line_of(text, m.start()), m.group(0)[:50])
    if first:
        f, line, what = first
        report('warning', 'privacy', f, line,
               f'The plugin handles personal data ({what.strip()}) but adds no privacy-policy text (wp_add_privacy_policy_content) '
               'or personal-data exporter/eraser; add them and say in the readme what is stored and why')


WRITES = {  # function -> index of the destination argument
    'file_put_contents': 0, 'fopen': 0, 'mkdir': 0, 'wp_mkdir_p': 0, 'touch': 0, 'copy': 1, 'rename': 1,
    'move_uploaded_file': 1, 'put_contents': 0, 'unzip_file': 1,
}


def check_plugin_dir_write(code):
    consts = set()
    for text in code.texts.values():
        for m in re.finditer(r"define\(\s*['\"](\w+)['\"]\s*,\s*(plugin_dir_path\(|__DIR__|dirname\(\s*__FILE__|WP_PLUGIN_DIR)", text):
            consts.add(m.group(1))
    plugin_path = r'plugin_dir_path\s*\(|__DIR__|dirname\s*\(\s*__FILE__|WP_PLUGIN_DIR'
    if consts:
        plugin_path += r'|\b(' + '|'.join(sorted(consts)) + r')\b'
    plugin_re = re.compile(plugin_path)
    call = re.compile(r'(?<![\w$])(?:->)?(' + '|'.join(WRITES) + r')\s*\(')
    for f, text in code.texts.items():
        for m in call.finditer(text):
            name = m.group(1)
            if name in ('put_contents',) and '->' not in text[m.start() - 2:m.start() + 2]:
                continue
            args, _ = split_args(text, m.end() - 1)
            idx = WRITES[name]
            if len(args) <= idx:
                continue
            if name == 'fopen' and (len(args) < 2 or not re.search(r'[waxc]', args[1].strip('\'"'))):
                continue
            dest = args[idx]
            if plugin_re.search(dest) and not re.search(r'upload|wp_upload_dir|WP_CONTENT_DIR\s*\.\s*[\'"]/uploads', dest, re.I):
                report('error', 'plugin-dir-write', f, line_of(text, m.start()),
                       f'{name}() writes into the plugin folder ({dest[:60]}): updates wipe it and it may not be writable; use wp_upload_dir()')


WRITES_DATA = re.compile(r'\b(update_option|add_option|update_post_meta|add_post_meta|wp_insert_post|wp_update_post|set_transient|'
                         r'wp_mail|wp_insert_user|update_user_meta|wp_insert_comment|file_put_contents|wp_handle_upload)\s*\(|'
                         r'\$wpdb->(insert|update|replace|query)\s*\(')
LIMITED = re.compile(r'rate_?limit|ratelimit|throttl|captcha|recaptcha|turnstile|hcaptcha|honeypot|akismet|'
                     r'(get|set)_transient\s*\([^;]*(REMOTE_ADDR|_ip\b|\bip\b|ip_hash|rate|limit|attempt|throttl)', re.I)


def check_rate_limit(code):
    for f, text in code.texts.items():
        for m in re.finditer(r'\badd_action\s*\(\s*[\'"]wp_ajax_nopriv_([\w-]+)[\'"]\s*,', text):
            bodies = code.callback_bodies(text, m.end())
            if not bodies:
                continue
            joined = '\n'.join(bodies)
            if WRITES_DATA.search(joined) and not LIMITED.search(joined):
                report('warning', 'rate-limit', f, line_of(text, m.start()),
                       f'wp_ajax_nopriv_{m.group(1)} lets visitors write data with no rate limit or spam protection '
                       '(a transient counter per IP, a CAPTCHA or a honeypot)')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--skip', default='')
    a = ap.parse_args()
    skip = set(filter(None, a.skip.split(',')))
    files = [f for f in sys.stdin.buffer.read().decode('utf-8', 'replace').split('\0') if f.endswith('.php') and os.path.isfile(f)]
    code = Code(files)
    for rule, fn in (('deactivation-data', check_deactivation), ('privacy', check_privacy),
                     ('plugin-dir-write', check_plugin_dir_write), ('rate-limit', check_rate_limit)):
        if rule not in skip:
            fn(code)
    for line in out:
        print(line)


if __name__ == '__main__':
    main()
