<?php if ( ! defined( 'ABSPATH' ) ) { die; } // Cannot access directly.
/**
 *
 * Array search key & value
 *
 * @since 1.0.0
 * @version 1.0.0
 *
 */
if ( ! function_exists( 'csf_array_search' ) ) {
  function csf_array_search( $array, $key, $value ) {

    $results = array();

    if ( is_array( $array ) ) {
      if ( isset( $array[$key] ) && $array[$key] == $value ) {
        $results[] = $array;
      }

      foreach ( $array as $sub_array ) {
        $results = array_merge( $results, csf_array_search( $sub_array, $key, $value ) );
      }

    }

    return $results;

  }
}

/**
 *
 * Between Microtime
 *
 * @since 1.0.0
 * @version 1.0.0
 *
 */
if ( ! function_exists( 'csf_timeout' ) ) {
  function csf_timeout( $timenow, $starttime, $timeout = 30 ) {
    return ( ( $timenow - $starttime ) < $timeout ) ? true : false;
  }
}

/**
 *
 * Check for wp editor api
 *
 * @since 1.0.0
 * @version 1.0.0
 *
 */
if ( ! function_exists( 'csf_wp_editor_api' ) ) {
  function csf_wp_editor_api() {
    global $wp_version;
    return version_compare( $wp_version, '4.8', '>=' );
  }
}

/**
 * bPlugins change: post HTML plus the SVG shapes used by this plugin's icons (section tabs, source picker, Pro lists).
 * wp_kses_post() removes inline SVG. No scripts, event handlers or links inside the SVG are allowed.
 */
if ( ! function_exists( 'csf_bpl_kses_html' ) ) {
  function csf_bpl_kses_html( $html ) {

    $paint = array_fill_keys( array( 'class', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin' ), true );

    $svg = array(
      'svg'      => array_fill_keys( array( 'xmlns', 'viewbox', 'width', 'height', 'aria-hidden', 'focusable' ), true ),
      'g'        => array(),
      'path'     => array( 'd' => true ),
      'polyline' => array( 'points' => true ),
      'line'     => array_fill_keys( array( 'x1', 'y1', 'x2', 'y2' ), true ),
      'rect'     => array_fill_keys( array( 'x', 'y', 'width', 'height', 'rx' ), true ),
      'circle'   => array_fill_keys( array( 'cx', 'cy', 'r' ), true ),
    );

    $allowed = wp_kses_allowed_html( 'post' );
    foreach ( $svg as $tag => $attributes ) {
      $allowed[ $tag ] = $attributes + $paint;
    }

    return wp_kses( $html, $allowed );

  }
}
