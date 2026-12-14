<?php
/**
 * Fade-up reveal animation for wbg-blocks on the front end.
 *
 * To turn the animation off for a block, add this to its block.json:
 *   "supports": { "wbgReveal": false }
 */

defined( 'ABSPATH' ) || exit;

add_filter( 'render_block', function ( $html, $block ) {
    // Front end only: skip the editor and REST previews (ServerSideRender).
    if ( is_admin() || wp_is_serving_rest_request() ) {
        return $html;
    }

    // Only our own blocks.
    if ( empty( $block['blockName'] ) || ! str_starts_with( $block['blockName'], 'wbg-blocks/' ) ) {
        return $html;
    }

    // Skip blocks that opt out in block.json.
    $type = WP_Block_Type_Registry::get_instance()->get_registered( $block['blockName'] );
    if ( $type && isset( $type->supports['wbgReveal'] ) && false === $type->supports['wbgReveal'] ) {
        return $html;
    }

    // Add the class to the block's outer element.
    $p = new WP_HTML_Tag_Processor( $html );
    if ( $p->next_tag() ) {
        $p->add_class( 'reveal' );
    }
    return $p->get_updated_html();
}, 10, 2 );

add_action( 'wp_enqueue_scripts', function () {
    $base_url  = plugin_dir_url( __DIR__ );  // URL of wbg-blocks/
    $base_path = plugin_dir_path( __DIR__ ); // server path of wbg-blocks/

    $css = 'assets/css/reveal.css';
    wp_enqueue_style(
        'wbg-reveal',
        $base_url . $css,
        [],
        filemtime( $base_path . $css )
    );

    $js = 'assets/js/reveal.js';
    wp_enqueue_script(
        'wbg-reveal',
        $base_url . $js,
        [],
        filemtime( $base_path . $js ),
        [ 'strategy' => 'defer' ]
    );
} );