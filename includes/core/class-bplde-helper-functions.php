<?php
/**
 * BPLDE Helper Functions Class.
 *
 * @package DocumentEmbedder
 */

namespace BPLDE\Helper;

if (!defined('ABSPATH')) {
    exit;
}

if (!class_exists('Functions')) {
    class Functions
    {

        /**
         * Where every "See Pro pricing" link in the admin points.
         *
         * The Help & Demos dashboard carries its own pricing page, so the links stay
         * inside WordPress instead of bouncing through the Freemius screen. It is a
         * HashRouter route, hence the fragment.
         *
         * @return string
         */
        public static function pricing_url()
        {
            $url = admin_url('edit.php?post_type=ppt_viewer&page=bplde-dashboard') . '#/pricing';

            return (string) apply_filters('bplde_pricing_url', $url);
        }

        public static function meta($id, $key, $default = false)
        {
            $meta = get_post_meta($id, 'ppv', true);
            if (isset($meta[$key])) {
                return $meta[$key];
            } else {
                return $default;
            }
        }

        /**
         * Validate a `flipbook` attribute: the flip style and the phone fallback. A flipbook
         * without a style keeps dFlip's default 3D book, which every flipbook had before the
         * setting existed.
         *
         * @param mixed $raw Block attribute or values read from meta.
         * @return array
         */
        public static function sanitize_flipbook($raw)
        {
            if (!is_array($raw)) {
                return [];
            }

            $clean = [];
            if (isset($raw['style']) && in_array($raw['style'], ['3d', 'soft', 'flat'], true)) {
                $clean['style'] = $raw['style'];
            }
            if (isset($raw['mobile2D']) && $raw['mobile2D'] !== '') {
                $clean['mobile2D'] = in_array($raw['mobile2D'], ['1', 1, 'true', true, 'yes', 'on'], true);
            }

            return $clean;
        }

        /**
         * A width or height as it may be printed in the page's CSS, or '' when it is not one.
         *
         * esc_html() leaves } and ; alone, so an unchecked size could end its declaration and add others, or restyle
         * the whole page. The scripts apply the same check (src/utils/safeCss.js), because typed
         * markup never passes through here.
         *
         * @param mixed $value Stored size: `80%`, `500`, `auto`, `calc(100vh - 80px)`.
         * @param mixed $unit  Unit for a size stored without one.
         * @return string
         */
        public static function css_size($value, $unit = 'px')
        {
            if (!is_string($value) && !is_int($value) && !is_float($value)) {
                return '';
            }

            $size   = rtrim(trim((string) $value), "; \t\n\r");
            $units  = 'px|%|em|rem|vw|vh|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|ch|ex|cm|mm|in|pt|pc';
            $number = '(?:\d+|\d*\.\d+)';

            if (preg_match('/^' . $number . '$/D', $size)) {
                return $size . (is_string($unit) && preg_match('/^(?:' . $units . ')$/iD', $unit) ? $unit : 'px');
            }
            if (preg_match('/^' . $number . '(?:' . $units . ')$/iD', $size)
                || in_array(strtolower($size), ['auto', 'min-content', 'max-content', 'fit-content', 'inherit', 'initial', 'unset'], true)) {
                return $size;
            }

            // One whole calc()/min()/max()/clamp()/var() call: plain characters, balanced
            // parentheses, no other function inside and no comment opener.
            if (preg_match('/^(?:calc|min|max|clamp|var)(\((?:[^()]++|(?1))*\))$/iD', $size)
                && preg_match('~^[\w%.,()+*/\s-]+$~D', $size)
                && strpos($size, '/*') === false
                && !preg_match('/(?<![\w-])(?!(?:calc|min|max|clamp|var)\()[\w-]+\(/i', $size)) {
                return $size;
            }

            return '';
        }

        /**
         * The `displayDimensions` attribute with every size checked. A size that fails is stored
         * as '', which both the page and the viewer read as "not set".
         *
         * @param mixed $raw Block attribute.
         * @return array
         */
        public static function sanitize_dimensions($raw)
        {
            $clean = [];
            foreach (['width', 'height'] as $key) {
                if (!is_array($raw) || !isset($raw[$key])) {
                    continue;
                }
                if (!is_array($raw[$key])) {
                    $clean[$key] = self::css_size($raw[$key]);
                    continue;
                }
                $clean[$key] = [];
                foreach (['desktop', 'tablet', 'mobile'] as $device) {
                    if (isset($raw[$key][$device])) {
                        $clean[$key][$device] = self::css_size($raw[$key][$device], isset($raw[$key]['unit']) ? $raw[$key]['unit'] : 'px');
                    }
                }
            }

            return $clean;
        }

        /**
         * The `flipbook` block attribute for a document, from its `ppv` meta.
         *
         * @param int $id Document (ppt_viewer) post id.
         * @return array
         */
        public static function document_flipbook($id)
        {
            return self::sanitize_flipbook([
                'style'    => self::meta($id, 'flipbook_style', null),
                'mobile2D' => self::meta($id, 'flipbook_mobile_2d', null),
            ]);
        }

        /**
         * Default of the metabox's phone fallback. Off for a document saved before the setting
         * existed, which renders the 3D book on phones too, so the form shows (and re-saves) what
         * it looks like; on for new documents.
         *
         * @return bool
         */
        public static function flipbook_mobile_2d_default()
        {
            global $pagenow;

            if ($pagenow === 'post-new.php') {
                return true;
            }

            // phpcs:disable WordPress.Security.NonceVerification -- read-only: only picks the default shown in the form
            $post_id = 0;
            if (isset($_GET['post'])) {
                $post_id = absint($_GET['post']);
            } elseif (isset($_POST['post_ID'])) {
                $post_id = absint($_POST['post_ID']);
            }
            // phpcs:enable WordPress.Security.NonceVerification

            return $post_id && get_post_status($post_id) === 'auto-draft';
        }


        /**
         * The locked-feature panel that closes every Pro-only section of the metabox.
         *
         * Built on the same .bplde-panel surface as the side-column cards, so the whole edit
         * screen speaks one visual language. The section name is what the copy leans on —
         * without it every section would read as the same advert repeated eight times.
         *
         * @param string[] $features Field names this section keeps locked.
         * @param string   $section  Section title, used in the supporting line.
         */
        public static function bplde_pro_feature_list($features, $section = '') {
            $count = count($features);

            $title = sprintf(
                /* translators: %d: number of Pro-only settings named in this block. */
                _n(
                    '%d more setting in Document Embedder Pro',
                    '%d more settings in Document Embedder Pro',
                    $count,
                    'document-emberdder'
                ),
                $count
            );

            $note = $section
                ? sprintf(
                    /* translators: %s: section name, e.g. "Viewer & Display". */
                    __('Everything below unlocks in %s with a licence key.', 'document-emberdder'),
                    $section
                )
                : __('Everything below unlocks with a licence key.', 'document-emberdder');

            $lock = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="4" y="10" width="16" height="10" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
            $arrow = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>';

            // Features may carry a small inline chip, e.g. a "PDF only" marker, so a
            // narrow span is allowed through. Everything else is escaped.
            $allowed = array('span' => array('class' => array()));

            $html  = '<div class="bplde-pro">';
            $html .= '<div class="bplde-pro__head">';
            $html .= '<span class="bplde-pro__badge">' . esc_html__('Pro', 'document-emberdder') . '</span>';
            $html .= '<div class="bplde-pro__headings">';
            $html .= '<h5 class="bplde-pro__title">' . esc_html($title) . '</h5>';
            $html .= '<p class="bplde-pro__note">' . esc_html($note) . '</p>';
            $html .= '</div></div>';

            $html .= '<ul class="bplde-pro__list">';
            foreach ($features as $feature) {
                $html .= '<li>' . $lock . '<span>' . wp_kses($feature, $allowed) . '</span></li>';
            }
            $html .= '</ul>';

            $html .= '<div class="bplde-pro__foot">';
            $html .= '<p>' . esc_html__('14-day refund policy · trusted by 9,000+ WordPress sites', 'document-emberdder') . '</p>';
            $html .= '<a class="bplde-pro__cta" href="' . esc_url(self::pricing_url()) . '">'
                . esc_html__('See Pro pricing', 'document-emberdder') . $arrow . '</a>';
            $html .= '</div></div>';

            return array(
                'type'    => 'content',
                // CSF appends this to the field wrapper, which is how the stylesheet
                // reaches this one field without touching any other.
                'class'   => 'bplde-pro-field',
                'content' => $html,
            );
        }

        public static function get_client_ip()
        {
            $ipaddress = '';
            if (isset($_SERVER['HTTP_CLIENT_IP']) && !empty($_SERVER['HTTP_CLIENT_IP'])) {
                $ipaddress = sanitize_text_field(wp_unslash($_SERVER['HTTP_CLIENT_IP']));
            } elseif (isset($_SERVER['HTTP_X_FORWARDED_FOR']) && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
                $ipaddress = explode(',', sanitize_text_field(wp_unslash($_SERVER['HTTP_X_FORWARDED_FOR'])))[0];
            } elseif (isset($_SERVER['HTTP_X_FORWARDED']) && !empty($_SERVER['HTTP_X_FORWARDED'])) {
                $ipaddress = sanitize_text_field(wp_unslash($_SERVER['HTTP_X_FORWARDED']));
            } elseif (isset($_SERVER['HTTP_FORWARDED_FOR']) && !empty($_SERVER['HTTP_FORWARDED_FOR'])) {
                $ipaddress = explode(',', sanitize_text_field(wp_unslash($_SERVER['HTTP_FORWARDED_FOR'])))[0];
            } elseif (isset($_SERVER['HTTP_FORWARDED']) && !empty($_SERVER['HTTP_FORWARDED'])) {
                $ipaddress = sanitize_text_field(wp_unslash($_SERVER['HTTP_FORWARDED']));
            } elseif (isset($_SERVER['REMOTE_ADDR']) && !empty($_SERVER['REMOTE_ADDR'])) {
                $ipaddress = sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR']));
            } else {
                $ipaddress = 'UNKNOWN';
            }

            return trim($ipaddress);
        }

        /**
         * What the download log stores in place of a visitor's IP address.
         *
         * A keyed one-way hash: the key is the site's own salt and the document ID is part of
         * it, so a stored value cannot be turned back into an address or used to follow a
         * visitor from one document to another. 45 characters, the width of the column.
         *
         * @param int    $document_id Document ID.
         * @param string $ip          Client IP.
         * @return string
         */
        public static function hash_download_ip($document_id, $ip)
        {
            return 'hash:' . substr(hash_hmac('sha256', (int) $document_id . '|' . $ip, wp_salt('auth')), 0, 40);
        }

        /**
         * Lead rows for the leads table, exports and REST, with hashed addresses replaced by a
         * readable label. Addresses saved by older versions or by Pro are shown as they are.
         *
         * @param array $leads Rows with an ip_address column.
         * @return array
         */
        public static function readable_lead_ips($leads)
        {
            foreach ((array) $leads as $i => $lead) {
                if (isset($lead['ip_address']) && 0 === strpos($lead['ip_address'], 'hash:')) {
                    $leads[$i]['ip_address'] = __('Hashed', 'document-emberdder');
                }
            }

            return (array) $leads;
        }

        /**
         * Neutralises spreadsheet formula injection in exported lead data.
         *
         * Name and email arrive from a public form, and the export is opened by an admin in
         * Excel or Sheets, where a leading =, +, - or @ is evaluated as a formula.
         *
         * @param mixed $value Raw field value.
         * @return mixed
         */
        public static function escape_csv_field($value)
        {
            if (is_string($value) && '' !== $value && in_array($value[0], array('=', '+', '-', '@', "\t", "\r"), true)) {
                return "'" . $value;
            }

            return $value;
        }

        /**
         * A document URL as it may reach the page, or '' when its scheme could run script.
         *
         * Block attributes live in post_content as JSON, which kses never inspects, so a
         * contributor can store `javascript:` there. The viewer turns that URL into links,
         * iframes and a programmatic click, so it is checked here, at output time, which also
         * cleans content saved before this check existed. Relative URLs and every protocol
         * WordPress allows in an href pass through unchanged.
         *
         * @param mixed $url Stored document URL.
         * @return string
         */
        public static function safe_doc_url($url)
        {
            if (!is_string($url) || $url === '') {
                return '';
            }

            // Read the scheme the way the browser will: the value reaches the page through
            // esc_attr(), which leaves existing entities alone, so `javascript&#58;` would
            // arrive decoded. Browsers also skip leading controls/spaces and ignore tabs and
            // newlines anywhere in the URL.
            $probe = $url;
            for ($i = 0; $i < 3; $i++) {
                $decoded = html_entity_decode($probe, ENT_QUOTES | ENT_HTML5, 'UTF-8');
                if ($decoded === $probe) {
                    break;
                }
                $probe = $decoded;
            }
            $probe = preg_replace('/[\t\n\r]/', '', ltrim($probe, "\x00..\x20"));

            if (preg_match('/^([a-z][a-z0-9+.\-]*):/i', $probe, $match)
                && !in_array(strtolower($match[1]), wp_allowed_protocols(), true)) {
                return '';
            }

            return $url;
        }

        /**
         * Whether the current request is allowed to resolve a document by ID.
         *
         * Every public entry point that turns a request-supplied ID into a file has to ask
         * this first. A download token only proves the plugin issued the URL, never that the
         * holder is entitled to the document, so authorization belongs here, at the point the
         * ID enters, rather than at the point the file is streamed.
         *
         * Three different kinds of ID legitimately arrive here, and the rule differs per kind:
         *
         *  - ppt_viewer / document_library / ordinary posts. These are addressable content,
         *    and their IDs are sequential and guessable, so an unpublished one must never be
         *    resolvable by an anonymous visitor. This is the case the security report covers.
         *  - Attachments. The document-embed block stores the media ID (docId: media.id), so
         *    this is the common path. Judged on the attachment's own status only, deliberately
         *    ignoring the parent's: media uploaded while editing one post is routinely embedded
         *    in another, and the parent is often an unrelated draft. Nothing leaks by allowing
         *    it, because the webserver already serves that exact file at its public upload URL
         *    without consulting WordPress at all.
         *  - The containing page, via the render.php get_the_ID() fallback for older embeds.
         *    Covered by the published-post rule.
         *
         * @param int $document_id Post, attachment, or document ID from the request.
         * @return bool
         */
        public static function can_read_document($document_id)
        {
            $document_id = (int) $document_id;

            if ($document_id <= 0) {
                return false;
            }

            $post = get_post($document_id);

            if (!$post) {
                return false;
            }

            if (current_user_can('read_post', $post->ID)) {
                // Author, editor, or admin of this document: always allowed.
                $allowed = true;
            } elseif ('attachment' === $post->post_type) {
                // Raw post_status on purpose. get_post_status() resolves an attachment's
                // "inherit" to the parent's status, which would deny a file that happens to
                // hang off a draft post but is embedded on a published one -- a routine
                // result of uploading media from inside one post and reusing it in another.
                $allowed = in_array($post->post_status, array('inherit', 'publish'), true);
            } else {
                $allowed = ('publish' === get_post_status($post)) && !post_password_required($post);
            }

            /**
             * Filters whether a document may be resolved by the current request.
             *
             * Escape hatch for sites that deliberately expose an unpublished document to
             * anonymous visitors. Off by default: the safe answer is the default answer.
             *
             * @param bool     $allowed     Whether the request is authorized.
             * @param int      $document_id The requested document ID.
             * @param \WP_Post $post        The resolved post object.
             */
            return (bool) apply_filters('bplde_can_read_document', $allowed, $document_id, $post);
        }

        /**
         * The per-IP download limit configured for a document.
         *
         * Read through the 'ppv' container on purpose. The metabox that authors this setting
         * runs under the 'ppv' prefix, so every one of its fields lands in that single
         * serialized meta row -- a standalone '_de_download_limit' row has never been written
         * by anything in the plugin, and reading one back always yielded an empty string.
         *
         * @param int $document_id Document ID.
         * @return int Configured limit, or 0 for "No Limit".
         */
        public static function download_limit($document_id)
        {
            return max(0, (int) self::meta((int) $document_id, '_de_download_limit', 0));
        }

        /**
         * How many downloads of a document are already recorded against an IP.
         *
         * @param int         $document_id Document ID.
         * @param string|null $ip          Client IP; defaults to the current request's.
         * @return int
         */
        public static function download_count_for_ip($document_id, $ip = null)
        {
            global $wpdb;

            $ip = (null === $ip) ? self::get_client_ip() : $ip;

            // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- querying custom table
            return (int) $wpdb->get_var($wpdb->prepare(
                "SELECT COUNT(*) FROM {$wpdb->prefix}docembedder_leads WHERE document_id = %d AND ip_address IN (%s, %s)",
                (int) $document_id,
                self::hash_download_ip($document_id, $ip),
                // Rows written before 2.5.4 hold the address itself and still count.
                $ip
            ));
        }

        /**
         * Whether an IP has used up its allowance for a document.
         *
         * This is the question to ask *before* recording a download. Every recorded row counts
         * against the limit and feeds the download counter, so a refusal decided after the
         * insert is a download that never happened but was still charged for.
         *
         * @param int         $document_id Document ID.
         * @param string|null $ip          Client IP; defaults to the current request's.
         * @return bool
         */
        public static function download_limit_reached($document_id, $ip = null)
        {
            $limit = self::download_limit($document_id);

            if ($limit <= 0) {
                return false;
            }

            return self::download_count_for_ip($document_id, $ip) >= $limit;
        }

        /**
         * Backstop for the delivery endpoint: whether an IP has more recorded downloads than
         * its allowance permits.
         *
         * Deliberately looser than download_limit_reached(). By the time a request reaches the
         * delivery route the row for the download in flight has already been written, so an
         * equal count is the last legitimate download rather than an over-run. What actually
         * stops a single issued URL being replayed is spend_download_token(), not this.
         *
         * @param int         $document_id Document ID.
         * @param string|null $ip          Client IP; defaults to the current request's.
         * @return bool
         */
        public static function download_allowance_exceeded($document_id, $ip = null)
        {
            $limit = self::download_limit($document_id);

            if ($limit <= 0) {
                return false;
            }

            return self::download_count_for_ip($document_id, $ip) > $limit;
        }

        /**
         * How long an issued download token stays valid.
         *
         * @return int Seconds.
         */
        public static function download_token_ttl()
        {
            /**
             * Filters the download token lifetime.
             *
             * @param int $ttl Seconds. Defaults to 12 hours.
             */
            return (int) apply_filters('bplde_download_token_ttl', 12 * HOUR_IN_SECONDS);
        }

        /**
         * How many times one issued download URL may deliver the file.
         *
         * Not 1. This endpoint answers a Range request with the whole body, so a browser
         * resuming an interrupted transfer starts over rather than continuing, and at one
         * delivery per grant a single dropped connection would cost the visitor a download
         * they were entitled to. Two is the smallest number that survives that without
         * turning the URL into an open tap.
         *
         * @return int
         */
        public static function download_token_max_uses()
        {
            /**
             * Filters how many deliveries one issued download URL is good for.
             *
             * @param int $uses Deliveries per grant. Defaults to 2.
             */
            return max(1, (int) apply_filters('bplde_download_token_max_uses', 2));
        }

        /**
         * How long after its first delivery a token may still be re-used.
         *
         * The spare delivery exists to cover a transfer that dropped, which happens within
         * minutes. Past this window the grant is done even if a use is left, so a link cannot
         * sit around for the rest of its 12-hour lifetime holding a second download.
         *
         * @return int Seconds.
         */
        public static function download_token_retry_window()
        {
            /**
             * Filters the window during which a download URL may be re-used.
             *
             * @param int $window Seconds. Defaults to 10 minutes.
             */
            return max(0, (int) apply_filters('bplde_download_token_retry_window', 10 * MINUTE_IN_SECONDS));
        }

        /**
         * Records one delivery against an issued token, and reports whether it was allowed.
         *
         * Without this a signed URL is good for unlimited downloads until it expires: the
         * limit counts rows in the leads table, those rows are written when a URL is minted
         * and never when the file is actually sent, so replaying one URL spends nothing.
         *
         * Call this at the point the response is committed to sending the file, never earlier
         * -- a request that turns out to fail an access check must not burn the visitor's link.
         *
         * @param string $token Verified download token from the request.
         * @return bool Whether this delivery may proceed.
         */
        public static function spend_download_token($token)
        {
            if (!is_string($token) || '' === $token) {
                return false;
            }

            // Keyed on a hash so the token itself is never written to the options table.
            $key   = 'bplde_dl_' . md5($token);
            $state = get_transient($key);
            $now   = time();

            if (!is_array($state) || !isset($state['uses'], $state['first'])) {
                $state = array('uses' => 0, 'first' => $now);
            }

            if ((int) $state['uses'] >= self::download_token_max_uses()) {
                return false;
            }

            if ((int) $state['uses'] > 0 && ($now - (int) $state['first']) > self::download_token_retry_window()) {
                return false;
            }

            $state['uses'] = (int) $state['uses'] + 1;

            // Outlives the token deliberately. If this record expired first, the token would
            // go back to being replayable for whatever is left of its own lifetime.
            set_transient($key, $state, self::download_token_ttl() + HOUR_IN_SECONDS);

            return true;
        }

        /**
         * Issues a download token for a document.
         *
         * Returned as "<timestamp>.<nonce>.<hash>", with both the timestamp and the random
         * nonce inside the signed material. The timestamp makes the token carry its own expiry
         * and stops it being back-dated; the nonce makes each grant a distinct string.
         *
         * That nonce is not decoration. Without it the token is fully determined by
         * (document, IP, second), so two links issued in the same second are byte-identical
         * and per-token delivery accounting silently collapses them into one grant -- which
         * would cap a document at two downloads per second even with the limit set to
         * "No Limit". The token is dot-delimited, so the segment has to stay alphanumeric.
         *
         * The compound string is passed straight through as the de_nonce query arg by the
         * existing front-end code, which needs no change to keep working.
         *
         * @param int    $document_id Document ID the token is issued for.
         * @param int    $timestamp   Issue time; defaults to now. Pass the embedded value to verify.
         * @param string $nonce       Random segment; defaults to a fresh one. Pass the embedded value to verify.
         * @return string
         */
        public static function create_download_token($document_id, $timestamp = 0, $nonce = '')
        {
            $timestamp = $timestamp ? (int) $timestamp : time();
            $nonce     = ('' === $nonce) ? wp_generate_password(12, false, false) : $nonce;
            $ip        = self::get_client_ip();

            $hash = wp_hash((int) $document_id . '|' . $ip . '|' . $timestamp . '|' . $nonce . '|de_download', 'nonce');

            return $timestamp . '.' . $nonce . '.' . $hash;
        }

        /**
         * Re-derives a token in the superseded two-segment format.
         *
         * Kept only so links minted before the nonce was added keep working for the rest of
         * their 12-hour lifetime. The signed material has to stay byte-identical to the old
         * create_download_token() or those links break on upgrade.
         *
         * @param int $document_id Document ID.
         * @param int $timestamp   Issue time embedded in the token.
         * @return string
         */
        private static function create_legacy_download_token($document_id, $timestamp)
        {
            $timestamp = (int) $timestamp;
            $ip        = self::get_client_ip();

            return $timestamp . '.' . wp_hash((int) $document_id . '|' . $ip . '|' . $timestamp . '|de_download', 'nonce');
        }

        /**
         * Whether a token's embedded issue time is inside the accepted window.
         *
         * @param int $timestamp Issue time embedded in the token.
         * @return bool
         */
        private static function download_token_time_valid($timestamp)
        {
            $age = time() - (int) $timestamp;

            // Reject expired tokens, and anything dated more than a few minutes ahead of the
            // server clock, which would otherwise extend the window indefinitely.
            return !($age > self::download_token_ttl() || $age < -(5 * MINUTE_IN_SECONDS));
        }

        /**
         * Verifies a download token against a document.
         *
         * Accepts both the current three-segment format and the superseded two-segment one,
         * so URLs already in flight when this ships stay valid until they expire on their own.
         *
         * @param string $token       Token from the request.
         * @param int    $document_id Document ID being requested.
         * @return bool
         */
        public static function verify_download_token($token, $document_id)
        {
            if (!is_string($token) || false === strpos($token, '.')) {
                return false;
            }

            $parts = explode('.', $token);

            // Current format: <timestamp>.<nonce>.<hash>
            if (3 === count($parts)) {
                list($timestamp, $nonce, $hash) = $parts;

                if ('' === $hash || '' === $nonce || !ctype_digit($timestamp) || !ctype_alnum($nonce)) {
                    return false;
                }

                if (!self::download_token_time_valid($timestamp)) {
                    return false;
                }

                return hash_equals(self::create_download_token($document_id, (int) $timestamp, $nonce), $token);
            }

            // Legacy format: <timestamp>.<hash>
            if (2 === count($parts)) {
                list($timestamp, $hash) = $parts;

                if ('' === $hash || !ctype_digit($timestamp)) {
                    return false;
                }

                if (!self::download_token_time_valid($timestamp)) {
                    return false;
                }

                return hash_equals(self::create_legacy_download_token($document_id, (int) $timestamp), $token);
            }

            return false;
        }
    }
}
