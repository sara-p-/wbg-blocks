<?php
/**
 * Fade-up reveal animation for wbg-blocks on the front end.
 *
 * Control per block in block.json under "supports":
 *   (not set)                             → animate the whole block (default)
 *   "wbgReveal": false                    → don't animate this block
 *   "wbgReveal": "some-class"             → animate children with that class instead
 *   "wbgReveal": [ "class-a", "class-b" ] → animate children with any of these classes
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

    $type   = WP_Block_Type_Registry::get_instance()->get_registered( $block['blockName'] );
    $reveal = $type->supports['wbgReveal'] ?? true;

    // Opted out entirely.
    if ( false === $reveal ) {
        return $html;
    }

    $p = new WP_HTML_Tag_Processor( $html );

    // Animate matching children instead of the block itself.
    if ( is_string( $reveal ) || is_array( $reveal ) ) {
        $classes = array_filter( (array) $reveal );
        while ( $p->next_tag() ) {
            foreach ( $classes as $class ) {
                if ( $p->has_class( $class ) ) {
                    $p->add_class( 'reveal' );
                    break;
                }
            }
        }
        return $p->get_updated_html();
    }

    // Default: animate the block's outer element.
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
    wp_add_inline_script( 'wbg-reveal', "document.documentElement.classList.add('js');", 'before' );
} );