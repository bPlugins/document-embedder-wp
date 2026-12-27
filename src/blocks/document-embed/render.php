<?php
// PHP render callback for bplde/document-embed to output React container

if (!defined('ABSPATH')) {
    exit;
}

(function() use ($attributes) {
    $id = wp_unique_id('bplde-embed-');
    $post_id = isset($attributes['docId']) ? intval($attributes['docId']) : get_the_ID();
    // First, so nothing below -- Insights, the viewer -- ever sees a script URL.
    if (isset($attributes['documentSource']['doc']) && class_exists('\BPLDE\Helper\Functions')) {
        $attributes['documentSource']['doc'] = \BPLDE\Helper\Functions::safe_doc_url($attributes['documentSource']['doc']);
    }

    // Extract dimensions for placeholder styling. Checked first: they are printed in the style attribute below.
    if (isset($attributes['displayDimensions']) && class_exists('\BPLDE\Helper\Functions')) {
        $attributes['displayDimensions'] = \BPLDE\Helper\Functions::sanitize_dimensions($attributes['displayDimensions']);
    }
    $displayDimensions = isset($attributes['displayDimensions']) ? $attributes['displayDimensions'] : [];
    $width = isset($displayDimensions['width']) ? $displayDimensions['width'] : [];
    $height = isset($displayDimensions['height']) ? $displayDimensions['height'] : [];

    $w_d = is_string($width) ? $width : ($width['desktop'] ?? '100%');
    $w_t = is_string($width) ? $width : ($width['tablet'] ?? '100%');
    $w_m = is_string($width) ? $width : ($width['mobile'] ?? '100%');

    $h_d = is_string($height) ? $height : ($height['desktop'] ?? '840px');
    $h_t = is_string($height) ? $height : ($height['tablet'] ?? '700px');
    $h_m = is_string($height) ? $height : ($height['mobile'] ?? '400px');

    // Check limit per IP if set
    $limit_reached = false;
    $download_count = 0;

    $downloadManagement = isset($attributes['downloadManagement']) ? $attributes['downloadManagement'] : [];
    $limit = isset($downloadManagement['_de_download_limit']) ? intval($downloadManagement['_de_download_limit']) : 0;

    if ($post_id) {
        $download_count = (int) get_post_meta($post_id, '_de_download_count', true);
    }

    if ($limit > 0 && $post_id && class_exists('\BPLDE\Helper\Functions')) {
        if (\BPLDE\Helper\Functions::download_count_for_ip($post_id) >= $limit) {
            $limit_reached = true;
        }
    }

    $user_data = [
        'isLoggedIn' => is_user_logged_in(),
        'userRoles' => is_user_logged_in() ? (array) wp_get_current_user()->roles : [],
        'limitReached' => $limit_reached,
        'downloadCount' => $download_count
    ];

    // Authoring copy for the empty state (it names the field to fill in). On for the document
    // metabox's live preview only — that request is nonce- and capability-verified in
    // BPLDE_Preview before it ever reaches here, and the capability is re-checked so appending
    // the query var to a public URL changes nothing.
    // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- cosmetic flag, guarded by the capability check below.
    if (!empty($_GET['bplde_preview']) && current_user_can('edit_posts')) {
        $attributes['_de_preview_editing'] = true;
    }

    if (class_exists('\BPLDE\Helper\Functions')) {
        $attributes['flipbook'] = \BPLDE\Helper\Functions::sanitize_flipbook(isset($attributes['flipbook']) ? $attributes['flipbook'] : []);
    }

    // Document Insights. A pasted URL has no id the download endpoint can serve, so its
    // downloads are reported by the browser instead.
    $de_raw_doc  = isset($attributes['documentSource']['doc']) ? (string) $attributes['documentSource']['doc'] : '';
    $de_insights = [];
    if (class_exists('\BPLDE\Model\Insights') && $de_raw_doc !== '') {
        $de_insights = \BPLDE\Model\Insights::markup(
            \BPLDE\Model\Insights::doc_key($de_raw_doc, $post_id),
            $post_id ? [] : ['data-bplde-dl' => '1']
        );
    }

    // Wide/Full alignment hands the width to the theme. Blocks saved before alignment
    // support have no `align` and keep their width settings exactly as before.
    $de_align = isset($attributes['align']) && in_array($attributes['align'], ['wide', 'full'], true) ? $attributes['align'] : '';

    // Enqueue frontend scripts and styles registered in block.json
    if (function_exists('enqueue_block_assets')) {
        wp_enqueue_script('wp-element');
    }

    // Load the dFlip library only when the PDF Flipbook/Slider viewer is selected.
    // Keeps the default/custom viewer paths untouched (no extra assets for existing users).
    $de_viewer = isset($attributes['documentSource']['viewer']) ? $attributes['documentSource']['viewer'] : 'default';
    if (in_array($de_viewer, ['flipbook', 'slider'], true) && wp_script_is('bplde-dflip-script', 'registered')) {
        wp_enqueue_script('bplde-dflip-script');
        wp_enqueue_style('bplde-dflip-style');
    }

    // The sizes go on the element as CSS variables; style.scss applies them per screen width.
    $de_sizes = ['h' => $h_d, 'h-tablet' => $h_t, 'h-mobile' => $h_m];
    if (!$de_align) {
        $de_sizes += ['w' => $w_d, 'w-tablet' => $w_t, 'w-mobile' => $w_m];
    }
    $de_style = '';
    foreach ($de_sizes as $de_name => $de_size) {
        // On a variable, "initial" and "unset" would clear the variable itself. For a size they mean auto.
        if (in_array(strtolower($de_size), ['initial', 'unset'], true)) {
            $de_size = 'auto';
        }
        if ($de_size !== '') {
            $de_style .= '--bplde-' . $de_name . ':' . $de_size . ';';
        }
    }
    ?>
    <div class="bplde-document-embed-frontend bplde-sized<?php echo $de_align ? ' align' . esc_attr($de_align) : ' bplde-sized-width'; ?>"
         style="<?php echo esc_attr($de_style); ?>"
         id="<?php echo esc_attr($id); ?>"
         data-attributes="<?php echo esc_attr(wp_json_encode($attributes)); ?>"
         data-user="<?php echo esc_attr(wp_json_encode($user_data)); ?>"
         data-post-id="<?php echo esc_attr($post_id); ?>"<?php foreach ($de_insights as $de_attr => $de_value) { printf(' %s="%s"', esc_attr($de_attr), esc_attr($de_value)); } ?>>
        <div class="bplde-loading-placeholder" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #f5f5f5; border: 1px solid #ddd; border-radius: 4px;">
            <p><?php esc_html_e('Loading Viewer...', 'document-emberdder'); ?></p>
        </div>
    </div>
    <?php
})();

