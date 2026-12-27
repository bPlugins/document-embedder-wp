<?php
/**
 * Read-only queries on the download log ({prefix}docembedder_leads).
 *
 * @package DocumentEmbedder
 */

namespace BPLDE\Model;

if (!defined('ABSPATH')) {
    exit;
}

if (!class_exists('BPLDE\Model\LeadsQuery')) {
    class LeadsQuery
    {
        /**
         * Every un-gated download writes a placeholder row with this address (AJAXCall::de_track_download),
         * so the table is a download log first and a lead list second. A "real" lead is any other row,
         * the same rule Insights uses.
         */
        const ANONYMOUS_EMAIL = 'anonymous@direct.download';

        /**
         * Values for the WHERE clause every query below spells out literally:
         *
         *     WHERE ( %d = 0 OR email <> %s )
         *       AND ( %d = 0 OR document_id = %d )
         *       AND ( %d = 0 OR ( downloaded_at >= %s AND downloaded_at < %s ) )
         *       AND ( %s = '' OR email LIKE %s OR name LIKE %s )
         *
         * Each group starts with a switch: 0 (or '') turns that filter off, so one fixed query
         * string serves every combination and nothing but placeholders goes into prepare().
         * Days are the site's calendar days, because downloaded_at is written with
         * current_time('mysql'); a range is [from 00:00, day after to 00:00).
         *
         * @param array $filters real_only, document_id, from, to, search
         * @return array Named values; each query passes them in the order of the placeholders above.
         */
        private static function where_values(array $filters)
        {
            global $wpdb;

            $real_only   = !empty($filters['real_only']) ? 1 : 0;
            $document_id = !empty($filters['document_id']) ? (int) $filters['document_id'] : 0;
            $has_range   = !empty($filters['from']) && !empty($filters['to']) ? 1 : 0;
            $from        = $has_range ? $filters['from'] . ' 00:00:00' : '';
            $to          = $has_range ? gmdate('Y-m-d', strtotime($filters['to']) + DAY_IN_SECONDS) . ' 00:00:00' : '';
            $search      = isset($filters['search']) ? (string) $filters['search'] : '';
            $like        = $search !== '' ? '%' . $wpdb->esc_like($search) . '%' : '';

            return [
                'real_only'   => $real_only,
                'anonymous'   => self::ANONYMOUS_EMAIL,
                'has_doc'     => $document_id ? 1 : 0,
                'document_id' => $document_id,
                'has_range'   => $has_range,
                'from'        => $from,
                'to'          => $to,
                'search'      => $search,
                'like'        => $like,
            ];
        }

        public static function count(array $filters)
        {
            global $wpdb;

            $w = self::where_values($filters);

            // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- custom table, read-only report
            return (int) $wpdb->get_var($wpdb->prepare(
                "SELECT COUNT(*) FROM {$wpdb->prefix}docembedder_leads
                 WHERE ( %d = 0 OR email <> %s )
                   AND ( %d = 0 OR document_id = %d )
                   AND ( %d = 0 OR ( downloaded_at >= %s AND downloaded_at < %s ) )
                   AND ( %s = '' OR email LIKE %s OR name LIKE %s )",
                $w['real_only'], $w['anonymous'], $w['has_doc'], $w['document_id'], $w['has_range'], $w['from'], $w['to'], $w['search'], $w['like'], $w['like']
            ));
        }

        /**
         * Rows per document id for a set of ids, in one query.
         *
         * @return array<int,int> document id => rows
         */
        public static function counts_by_document(array $ids, array $filters = [])
        {
            global $wpdb;

            $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
            if (!$ids) {
                return [];
            }

            $w = self::where_values($filters);

            // One %d per id, built inside the call so the query holds only placeholders. The sniff
            // cannot count a variable-length IN list, hence ReplacementsWrongNumber (a warning).
            // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.PreparedSQLPlaceholders.ReplacementsWrongNumber -- custom table, read-only report
            $rows = $wpdb->get_results($wpdb->prepare(
                "SELECT document_id, COUNT(*) AS total FROM {$wpdb->prefix}docembedder_leads
                 WHERE ( %d = 0 OR email <> %s )
                   AND ( %d = 0 OR document_id = %d )
                   AND ( %d = 0 OR ( downloaded_at >= %s AND downloaded_at < %s ) )
                   AND ( %s = '' OR email LIKE %s OR name LIKE %s )
                   AND document_id IN (" . implode(',', array_fill(0, count($ids), '%d')) . ')
                 GROUP BY document_id',
                $w['real_only'], $w['anonymous'], $w['has_doc'], $w['document_id'], $w['has_range'], $w['from'], $w['to'], $w['search'], $w['like'], $w['like'],
                ...$ids
            ));

            $out = array_fill_keys($ids, 0);
            foreach ((array) $rows as $row) {
                $out[(int) $row->document_id] = (int) $row->total;
            }

            return $out;
        }

        /**
         * A page of real leads. ip_address is deliberately not selected: these rows leave the site
         * (to whichever AI service the site owner connects), and an IP is not needed to act on a lead.
         *
         * @param array $filters document_id, from, to, search
         * @return array[] id, name, email, document_id, document_title, downloaded_at
         */
        public static function find(array $filters, $order, $limit, $offset)
        {
            global $wpdb;

            $filters['real_only'] = true;
            $w                    = self::where_values($filters);
            $limit                = (int) $limit;
            $offset               = (int) $offset;

            // Two literal queries rather than an interpolated direction, so the SQL string stays fixed.
            if ($order === 'oldest') {
                // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- custom table, read-only report
                return (array) $wpdb->get_results($wpdb->prepare(
                    "SELECT id, name, email, document_id, document_title, downloaded_at FROM {$wpdb->prefix}docembedder_leads
                     WHERE ( %d = 0 OR email <> %s )
                       AND ( %d = 0 OR document_id = %d )
                       AND ( %d = 0 OR ( downloaded_at >= %s AND downloaded_at < %s ) )
                       AND ( %s = '' OR email LIKE %s OR name LIKE %s )
                     ORDER BY downloaded_at ASC, id ASC LIMIT %d OFFSET %d",
                    $w['real_only'], $w['anonymous'], $w['has_doc'], $w['document_id'], $w['has_range'], $w['from'], $w['to'], $w['search'], $w['like'], $w['like'], $limit, $offset
                ), ARRAY_A);
            }

            // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- custom table, read-only report
            return (array) $wpdb->get_results($wpdb->prepare(
                "SELECT id, name, email, document_id, document_title, downloaded_at FROM {$wpdb->prefix}docembedder_leads
                 WHERE ( %d = 0 OR email <> %s )
                   AND ( %d = 0 OR document_id = %d )
                   AND ( %d = 0 OR ( downloaded_at >= %s AND downloaded_at < %s ) )
                   AND ( %s = '' OR email LIKE %s OR name LIKE %s )
                 ORDER BY downloaded_at DESC, id DESC LIMIT %d OFFSET %d",
                $w['real_only'], $w['anonymous'], $w['has_doc'], $w['document_id'], $w['has_range'], $w['from'], $w['to'], $w['search'], $w['like'], $w['like'], $limit, $offset
            ), ARRAY_A);
        }
    }
}
