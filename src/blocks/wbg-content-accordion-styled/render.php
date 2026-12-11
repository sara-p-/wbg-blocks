<?php
/**
 * Content - Accordion Styled: front-end render.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner blocks markup.
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

$wbg_subheading     = isset( $attributes['subheading'] ) ? $attributes['subheading'] : '';
$wbg_heading        = isset( $attributes['heading'] ) ? $attributes['heading'] : '';
$wbg_color_mode     = isset( $attributes['colorMode'] ) ? $attributes['colorMode'] : 'dark';
$wbg_has_subheading = '' !== trim( wp_strip_all_tags( $wbg_subheading ) );
$wbg_has_heading    = '' !== trim( wp_strip_all_tags( $wbg_heading ) );

// Overlap image: the one chosen in the sidebar, or the default SVG.
// The attachment ID is checked first so the URL stays right if the site moves.
$wbg_image_id  = isset( $attributes['overlapImageId'] ) ? absint( $attributes['overlapImageId'] ) : 0;
$wbg_image_url = $wbg_image_id ? wp_get_attachment_image_url( $wbg_image_id, 'full' ) : '';

if ( ! $wbg_image_url && ! empty( $attributes['overlapImageUrl'] ) ) {
	$wbg_image_url = $attributes['overlapImageUrl'];
}

if ( ! $wbg_image_url ) {
	// Default, built from the uploads folder so it works on any domain.
	$wbg_upload_dir = wp_get_upload_dir();
	$wbg_image_url  = trailingslashit( $wbg_upload_dir['baseurl'] ) . '2026/12/FAQ-vector.svg';
}

// Top padding, passed to the CSS so the mobile image can be placed relative
// to the top of the green box. "var:preset|spacing|60" becomes
// "var(--wp--preset--spacing--60)"; plain values ("40px") pass through.
$wbg_pad_top_raw = $attributes['style']['spacing']['padding']['top'] ?? '';
$wbg_pad_top     = '';

if ( is_string( $wbg_pad_top_raw ) && '' !== $wbg_pad_top_raw ) {
	if ( str_starts_with( $wbg_pad_top_raw, 'var:' ) ) {
		$wbg_preset  = preg_replace( '/[^a-z0-9|\-]/i', '', substr( $wbg_pad_top_raw, 4 ) );
		$wbg_pad_top = 'var(--wp--' . str_replace( '|', '--', $wbg_preset ) . ')';
	} else {
		$wbg_pad_top = $wbg_pad_top_raw;
	}
}

$wbg_wrapper_css = $wbg_pad_top ? '--wbg-pad-top:' . $wbg_pad_top . ';' : '';

$wbg_classes = array( 'wbg-content-accordion-styled', 'alignfull' );

if ( 'light' === $wbg_color_mode ) {
	$wbg_classes[] = 'is-color-mode--light';
}

// Also outputs the top/bottom padding and background color from block supports.
$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => implode( ' ', $wbg_classes ),
		'style' => safecss_filter_attr( $wbg_wrapper_css ),
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <img class="wbg-content-accordion-styled__media" src="<?php echo esc_url( $wbg_image_url ); ?>" alt=""
    decoding="async" />

  <div class="wbg-content-accordion-styled__wrapper">
    <div class="wbg-content-accordion-styled__column">
      <div class="wbg-content-accordion-styled__header">
        <div class="wbg-content-accordion-styled__placeholder" aria-hidden="true">
          <?php // Invisible copy of the image: gives the row the image's height. ?>
          <img class="wbg-content-accordion-styled__spacer" src="<?php echo esc_url( $wbg_image_url ); ?>" alt=""
            decoding="async" />
        </div>

        <div class="wbg-content-accordion-styled__content">
          <?php if ( $wbg_has_subheading ) : ?>
          <h2 class="wbg-content-accordion-styled__subheading fake--h6"><?php echo wp_kses_post( $wbg_subheading ); ?>
          </h2>
          <?php endif; ?>

          <?php if ( $wbg_has_heading ) : ?>
          <h2 class="wp-block-heading h2--alt wbg-content-accordion-styled__heading">
            <?php echo wp_kses_post( $wbg_heading ); ?></h2>
          <?php endif; ?>
        </div>
      </div>

      <div class="wbg-content-accordion-styled__items">
        <?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
      </div>
    </div>
  </div>
</div>