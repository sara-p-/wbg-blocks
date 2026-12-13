<?php
/**
 * Content - Media: front-end render.
 *
 * A full-width section that holds an image, video, shortcode or custom HTML.
 * The inner blocks are rendered by WP and passed in as $content.
 *
 * Content width (`contentWidth`)
 * - standard (default): __wrapper is the WP wide width.
 * - wide: adds .content--wide, and __wrapper is the theme.json
 *   settings.custom.layout.extra-wide width.
 *
 * Top/bottom padding, background color and background image come from WP's
 * native block supports. get_block_wrapper_attributes() adds the padding and
 * color classes/styles, and WP adds the background image styles to the
 * outer div.
 *
 * Autoplaying videos: `autoplay` is removed and preload set to "none", so
 * the browser doesn't download them on page load. view.js plays them only
 * while they're on screen, keeps them paused for reduced motion / data
 * saver, and adds a pause/play button to videos without controls.
 *
 * Markup
 * - .wbg-content-media.alignfull: background, top/bottom padding.
 *   - __wrapper: the inner blocks. Width from the content width setting,
 *     with WP root padding left and right.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Rendered inner blocks.
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/*
 * Attributes.
 * ------------------------------------------------------------------------ */

$wbg_is_wide = isset( $attributes['contentWidth'] ) && 'wide' === $attributes['contentWidth'];

// Nothing to show if there's no media.
if ( '' === trim( (string) $content ) ) {
	return;
}

/*
 * Autoplaying videos: hand them to view.js.
 * ------------------------------------------------------------------------ */

if ( str_contains( $content, '<video' ) ) {
	$wbg_tags = new WP_HTML_Tag_Processor( $content );

	while ( $wbg_tags->next_tag( 'video' ) ) {
		if ( null === $wbg_tags->get_attribute( 'autoplay' ) ) {
			continue;
		}

		$wbg_tags->remove_attribute( 'autoplay' );
		$wbg_tags->set_attribute( 'muted', true );
		$wbg_tags->set_attribute( 'playsinline', true );
		$wbg_tags->set_attribute( 'preload', 'none' );
		$wbg_tags->set_attribute( 'data-wbg-autoplay', true );
		$wbg_tags->set_attribute( 'data-label-pause', __( 'Pause video', 'wbg-blocks' ) );
		$wbg_tags->set_attribute( 'data-label-play', __( 'Play video', 'wbg-blocks' ) );
	}

	$content = $wbg_tags->get_updated_html();
}

/*
 * Output.
 * ------------------------------------------------------------------------ */

$wbg_classes = array( 'wbg-content-media', 'alignfull' );
if ( $wbg_is_wide ) {
	$wbg_classes[] = 'content--wide';
}

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => implode( ' ', $wbg_classes ),
	)
);
?>
<div
  <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes(). ?>>
  <div class="wbg-content-media__wrapper">
    <?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks. ?>
  </div>
</div>