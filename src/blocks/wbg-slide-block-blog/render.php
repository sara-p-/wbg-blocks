<?php
/**
 * Slide - Block - Blog: front-end render.
 *
 * Shows ONE blog post, passed in by the parent Slider - Block - Blog through
 * block context (postId / postType). The parent runs the query and renders
 * this block once per post; this file only reads the post it's given.
 *
 * In the editor, ServerSideRender sends the post as `post_id`, and WP turns
 * that into the same postId context.
 *
 * Field mapping (post / ACF field -> slide part):
 * - Post date        -> meta column, h3.fake--h5 (same styling as the
 *                       Slide - Block - Post date)
 * - Permalink        -> meta column, "Read More" button, with the post title
 *                       added as screen-reader-only text
 * - Post title       -> content column, h2 heading
 * - Excerpt          -> content column, text
 * - Featured image   -> the block's background image
 * - overlay (ACF)    -> true/false: a dark see-through gradient over the
 *                       image (default false)
 *
 * @var array    $attributes Block attributes (none).
 * @var string   $content    Unused (dynamic block, no inner blocks).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

/*
 * Post: from block context.
 * ------------------------------------------------------------------------ */

// Same filter the parent slider uses for its post types.
$wbg_post_types = (array) apply_filters( 'wbg_slider_block_blog_post_types', array( 'post' ) );

$wbg_post_id = isset( $block->context['postId'] ) ? absint( $block->context['postId'] ) : 0;
$wbg_post    = $wbg_post_id ? get_post( $wbg_post_id ) : null;

// Only a published blog post. This also skips the extra copy WP renders as
// the parent's $content before the parent runs its query (that copy gets
// the page's own ID).
if (
	! $wbg_post instanceof WP_Post
	|| 'publish' !== $wbg_post->post_status
	|| ! in_array( $wbg_post->post_type, $wbg_post_types, true )
) {
	return;
}

$wbg_post_id = $wbg_post->ID;

/*
 * Helpers.
 * ------------------------------------------------------------------------ */

// True when a value has visible text (ignores tags and &nbsp;).
$wbg_has_text = static function ( $value ) {
	return '' !== trim( str_replace( '&nbsp;', ' ', wp_strip_all_tags( (string) $value ) ) );
};

/*
 * Post data.
 * ------------------------------------------------------------------------ */

$wbg_heading   = get_the_title( $wbg_post );
$wbg_title_sr  = wp_strip_all_tags( $wbg_heading ); // Plain text for the screen-reader label.
$wbg_permalink = get_permalink( $wbg_post );
$wbg_date      = get_the_date( '', $wbg_post ); // Site's date format (Settings > General).
$wbg_date_iso  = get_the_date( 'c', $wbg_post );

// Excerpt: the hand-written one, or WP's automatic one from the content.
// Plain text, so wrap it in <p> to match the description spacing.
$wbg_text = get_the_excerpt( $wbg_post );
if ( $wbg_has_text( $wbg_text ) ) {
	$wbg_text = wpautop( $wbg_text );
}

// ACF true/false "overlay" (default false). Falls back to raw post meta,
// where ACF saves true as "1", if ACF is inactive.
$wbg_overlay_value = function_exists( 'get_field' )
	? get_field( 'overlay', $wbg_post_id )
	: get_post_meta( $wbg_post_id, 'overlay', true );
$wbg_has_overlay   = in_array( $wbg_overlay_value, array( true, 1, '1', 'true' ), true );

/*
 * Featured image -> the block's background.
 * Size/position/repeat come from the defaults in style.scss.
 * ------------------------------------------------------------------------ */

$wbg_image_url = get_the_post_thumbnail_url( $wbg_post_id, 'full' );
$wbg_image_css = $wbg_image_url ? 'background-image:url("' . esc_url( $wbg_image_url ) . '");' : '';

/*
 * Output.
 * ------------------------------------------------------------------------ */

$wbg_wrapper_classes = array( 'wbg-slide-block-blog' );
if ( $wbg_has_overlay ) {
	$wbg_wrapper_classes[] = 'wbg-slide-block-blog--overlay';
}

$wbg_wrapper_args = array( 'class' => implode( ' ', $wbg_wrapper_classes ) );
if ( '' !== $wbg_image_css ) {
	$wbg_wrapper_args['style'] = $wbg_image_css;
}
$wbg_wrapper_attributes = get_block_wrapper_attributes( $wbg_wrapper_args );
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <div class="wbg-slide-block-blog__inner">
    <div class="wbg-slide-block-blog__col wbg-slide-block-blog__col--meta">
      <?php if ( $wbg_has_text( $wbg_date ) ) : ?>
      <div class="wbg-slide-block-blog__meta">
        <h3 class="wbg-slide-block-blog__meta-line wbg-slide-block-blog__datetime fake--h5">
          <time class="wbg-slide-block-blog__date"
            datetime="<?php echo esc_attr( $wbg_date_iso ); ?>"><?php echo esc_html( $wbg_date ); ?></time>
        </h3>
      </div>
      <?php endif; ?>

      <?php if ( $wbg_permalink ) : ?>
      <div class="wp-block-buttons wbg-slide-block-blog__buttons">
        <div class="wp-block-button wbg-slide-block-blog__button">
          <?php
						// Visible "Read More", plus "about {post title}" for screen
						// readers, so each slide's link has a unique name.
						/* translators: %s: post title. */
						$wbg_sr_text = sprintf( __( 'about %s', 'wbg-blocks' ), $wbg_title_sr );
						?>
          <a class="wp-block-button__link wp-element-button"
            href="<?php echo esc_url( $wbg_permalink ); ?>"><?php esc_html_e( 'Read More', 'wbg-blocks' ); ?><span
              class="wbg-slide-block-blog__sr-only screen-reader-text">
              <?php echo esc_html( $wbg_sr_text ); ?></span></a>
        </div>
      </div>
      <?php endif; ?>
    </div>

    <div class="wbg-slide-block-blog__col wbg-slide-block-blog__col--content">
      <?php if ( $wbg_has_text( $wbg_heading ) ) : ?>
      <h2 class="wp-block-heading wbg-slide-block-blog__heading"><?php echo wp_kses_post( $wbg_heading ); ?></h2>
      <?php endif; ?>

      <?php if ( $wbg_has_text( $wbg_text ) ) : ?>
      <div class="wbg-slide-block-blog__text">
        <?php echo wp_kses_post( $wbg_text ); ?>
      </div>
      <?php endif; ?>
    </div>
  </div>
</div>