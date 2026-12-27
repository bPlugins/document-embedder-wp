<?php
/**
 * BPLDE Shortcode Controller.
 *
 * @package DocumentEmbedder
 */

namespace BPLDE\Model;

use BPLDE\Helper\Functions;
use BPLDE\Helper\DefaultArgs;

if (!defined('ABSPATH')) {
    exit;
}

if (!class_exists('Shortcode')) {
    class Shortcode {
        protected static $_instance = null;

        public function __construct()
        {
            add_shortcode('doc', [$this, 'doc']);
        }

        public static function instance()
        {
            if (self::$_instance === null) {
                self::$_instance = new self();
            }
            return self::$_instance;
        }

        public function doc($atts)
        {
            // [doc] with no attributes passes '' and no id: fall back to the current post,
            // which is what the missing index resolved to before, minus the notice.
            $atts = is_array($atts) ? $atts : [];
            if (!isset($atts['id'])) {
                $atts['id'] = get_the_ID();
            }

            $post_type = get_post_type($atts['id']);

            if ($post_type != 'ppt_viewer') {
                return false;
            }

            $post_id = $atts['id'];
            $post = get_post($post_id);
            if (post_password_required($post)) {
                return get_the_password_form($post);
            }

            switch ($post->post_status) {
                case 'publish':
                    return $this->html($atts['id'], $atts);

                case 'private':
                    // ppt_viewer is capability_type 'page': read_post maps to read_private_pages
                    // (and lets the document's own author see it), as core does for private pages.
                    if (current_user_can('read_post', $post_id)) {
                        return $this->html($atts['id'], $atts);
                    }
                    return '';

                case 'draft':
                case 'pending':
                case 'future':
                    if (current_user_can('edit_post', $post_id)) {
                        return $this->html($atts['id'], $atts);
                    }
                    return '';

                default:
                    return '';
            }
        }

        public function doc_data($id, $atts = [])
        {
            $width = Functions::meta($id, 'width', ['width' => '100', 'unit' => '%']);
            $height = Functions::meta($id, 'height', ['height' => 600, 'unit' => 'px']);

            $result = [
                'doc' => Functions::meta($id, 'doc', ''),
                'width' => $width['width'] . $width['unit'],
                'height' => $height['height'] . $height['unit'],
                'width_tablet' => Functions::meta($id, 'width_tablet', ''),
                'width_mobile' => Functions::meta($id, 'width_mobile', ''),
                'height_tablet' => Functions::meta($id, 'height_tablet', ''),
                'height_mobile' => Functions::meta($id, 'height_mobile', ''),
                'showName' => Functions::meta($id, 'showName'),
                'download' => Functions::meta($id, 'download', '0'),
                'downloadButtonText' => Functions::meta($id, 'downloadButtonText', Functions::meta($id, '_de_download_label', 'Download')),
                '_de_download_position' => Functions::meta($id, '_de_download_position', 'toolbar'),
                '_de_download_behavior' => Functions::meta($id, '_de_download_behavior', 'download'),
                '_de_download_filename' => Functions::meta($id, '_de_download_filename', ''),
                '_de_download_show_count' => Functions::meta($id, '_de_download_show_count', '0'),
                '_de_download_limit' => Functions::meta($id, '_de_download_limit', '0'),
                'viewer' => Functions::meta($id, 'viewer', 'default'),
                'gviewFallback' => Functions::meta($id, 'gviewFallback', true),
                'id' => $id
            ];

            if (empty($result['_de_download_label'])) {
                $result['_de_download_label'] = $result['downloadButtonText'] ? $result['downloadButtonText'] : 'Download';
            }

            $override_map = [
                'download' => 'download',
                'download_label' => '_de_download_label',
                'download_position' => '_de_download_position',
                'download_behavior' => '_de_download_behavior',
                'download_filename' => '_de_download_filename',
                'download_limit' => '_de_download_limit',
                'show_count' => '_de_download_show_count',
            ];
            foreach ($override_map as $att_key => $data_key) {
                if (isset($atts[$att_key])) {
                    if (in_array($atts[$att_key], ['yes', 'true', '1'], true)) {
                        $result[$data_key] = '1';
                    } elseif (in_array($atts[$att_key], ['no', 'false', '0'], true)) {
                        $result[$data_key] = '0';
                    } else {
                        $result[$data_key] = $atts[$att_key];
                    }
                }
            }

            // Check Limit per IP
            $limit = (int) $result['_de_download_limit'];
            $result['limit_reached'] = false;
            if ($limit > 0) {
                if (Functions::download_count_for_ip($id) >= $limit) {
                    $result['limit_reached'] = true;
                }
            }

            $result = apply_filters('bplde_doc_data', $result, $id);
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- backward compatibility hook
            return apply_filters('ppv_doc_data', $result, $id);
        }

        public static function get_block_attributes($data)
        {
            $parse_dim = function ($prop, $default, $type = 'width') {
                if (is_array($prop)) {
                    if (isset($prop[$type]) && $prop[$type] !== '') {
                        return $prop[$type] . (isset($prop['unit']) ? $prop['unit'] : 'px');
                    }
                    return $default;
                }
                $val = !empty($prop) ? $prop : $default;
                return is_numeric($val) ? $val . 'px' : $val;
            };

            $w_d = $parse_dim(isset($data['width']) ? $data['width'] : '', '100%', 'width');
            $w_t = $parse_dim(isset($data['width_tablet']) ? $data['width_tablet'] : '', $w_d, 'width');
            $w_m = $parse_dim(isset($data['width_mobile']) ? $data['width_mobile'] : '', $w_t, 'width');

            $h_d = $parse_dim(isset($data['height']) ? $data['height'] : '', '600px', 'height');
            $h_t = $parse_dim(isset($data['height_tablet']) ? $data['height_tablet'] : '', $h_d, 'height');
            $h_m = $parse_dim(isset($data['height_mobile']) ? $data['height_mobile'] : '', $h_t, 'height');

            $viewer = isset($data['viewer']) ? $data['viewer'] : 'default';

            return [
                'docId' => isset($data['id']) ? intval($data['id']) : 0,
                // Flip Style and the phone fallback, read from the document's meta.
                'flipbook' => Functions::document_flipbook(isset($data['id']) ? $data['id'] : 0),
                'documentSource' => [
                    'doc' => isset($data['doc']) ? $data['doc'] : '',
                    'viewer' => $viewer,
                    'googleDrive' => isset($data['googleDrive']) && in_array($data['googleDrive'], ['1', 1, 'true', true, 'yes'], true),
                ],
                'toolbar' => [
                    'showName' => isset($data['showName']) && in_array($data['showName'], ['1', 1, 'true', true, 'yes'], true),
                    'download' => isset($data['download']) && in_array($data['download'], ['1', 1, 'true', true, 'yes'], true),
                    '_de_download_position' => isset($data['_de_download_position']) ? $data['_de_download_position'] : 'toolbar',
                ],
                'displayDimensions' => [
                    'width' => [
                        'desktop' => $w_d,
                        'tablet' => $w_t,
                        'mobile' => $w_m,
                    ],
                    'height' => [
                        'desktop' => $h_d,
                        'tablet' => $h_t,
                        'mobile' => $h_m,
                    ]
                ],
                'downloadManagement' => [
                    'downloadButtonText' => isset($data['downloadButtonText']) ? $data['downloadButtonText'] : 'Download',
                    '_de_download_behavior' => isset($data['_de_download_behavior']) ? $data['_de_download_behavior'] : 'download',
                    '_de_download_filename' => isset($data['_de_download_filename']) ? $data['_de_download_filename'] : '',
                    '_de_download_show_count' => isset($data['_de_download_show_count']) && in_array($data['_de_download_show_count'], ['1', 1, 'true', true, 'yes'], true),
                    '_de_download_limit' => isset($data['_de_download_limit']) ? intval($data['_de_download_limit']) : 0,
                ],
                'performance' => [
                    'gviewFallback' => true,
                ]
            ];
        }

        public function html($id, $atts = [])
        {
            $data = $this->doc_data($id, $atts);
            $data = DefaultArgs::parseArgs($data);

            $block = [
                'blockName' => 'bplde/document-embed',
                'attrs' => self::get_block_attributes($data),
                'innerHTML' => '',
                'innerContent' => [],
            ];

            wp_enqueue_script('bplde-document-embed-view-script');
            wp_enqueue_style('bplde-document-embed-style');

            $viewer = isset($data['viewer']) ? $data['viewer'] : 'default';
            if (in_array($viewer, ['flipbook', 'slider'], true) && wp_script_is('bplde-dflip-script', 'registered')) {
                wp_enqueue_script('bplde-dflip-script');
                wp_enqueue_style('bplde-dflip-style');
            }

            $output = render_block($block);
            $output = apply_filters('bplde_shortcode_html', $output, $data);
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- backward compatibility hook
            return apply_filters('ppv_shortcode_html', $output, $data);
        }
    }

    Shortcode::instance();
}
