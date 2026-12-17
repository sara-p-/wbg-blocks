<?php
/**
 * Content Banner: front-end render.
 *
 * Structure:
 * - The block (alignfull) holds a __viewport, which clips the moving __track.
 * - __track holds one __set, which holds one __group: the h2 and the inner
 *   Buttons block (in __buttons). view.js repeats the group until a set is wider than the screen, copies
 *   the set, and slides the track left by one set's width on a loop.
 * - Without view.js running (no JavaScript, reduced motion, or a small
 *   screen), only the original group shows: centred, and stacked on small
 *   screens.
 *
 * Accessibility: the copies view.js makes are aria-hidden and their links
 * have tabindex="-1", so screen readers and keyboard users meet the heading
 * and buttons once. Mouse and touch users can click any copy. The
 * pause / play button (WCAG 2.2.2) comes first in the markup, so keyboard
 * users reach it before the moving content. view.js unhides it.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Rendered inner blocks (the Buttons block).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

$wbg_heading = $attributes['heading'] ?? '';

$wbg_has_content = static function ( $html ) {
	return '' !== trim( wp_strip_all_tags( (string) $html ) );
};

// Buttons with no text have nothing to click, so skip the Buttons block
// when none of its buttons has text.
$wbg_buttons_html = $wbg_has_content( $content ) ? $content : '';

// Nothing to show.
if ( ! $wbg_has_content( $wbg_heading ) && '' === $wbg_buttons_html ) {
	return;
}

// Scroll speed in pixels per second, kept within the editor's range
// (10–150). view.js reads it from --wbg-content-banner-speed.
$wbg_speed = (float) ( $attributes['speed'] ?? 40 );
$wbg_speed = min( 150, max( 10, $wbg_speed ) );

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => 'wbg-content-banner alignfull is-marquee',
		'style' => sprintf( '--wbg-content-banner-speed:%s;', $wbg_speed ),
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <button type="button" class="wbg-content-banner__toggle"
    aria-label="<?php esc_attr_e( 'Pause scrolling banner', 'wbg-blocks' ); ?>"
    data-label-pause="<?php esc_attr_e( 'Pause scrolling banner', 'wbg-blocks' ); ?>"
    data-label-play="<?php esc_attr_e( 'Play scrolling banner', 'wbg-blocks' ); ?>" hidden>
    <svg class="wbg-content-banner__icon-pause" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <rect x="3" y="2" width="3.5" height="12" rx="1" />
      <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
    </svg>
    <svg class="wbg-content-banner__icon-play" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z" />
    </svg>
  </button>

  <div class="wbg-content-banner__viewport">
    <div class="wbg-content-banner__track">
      <div class="wbg-content-banner__set">
        <div class="wbg-content-banner__group">
          <?php if ( $wbg_has_content( $wbg_heading ) ) : ?>
          <h2 class="wp-block-heading wbg-content-banner__heading"><?php echo wp_kses_post( $wbg_heading ); ?></h2>
          <?php endif; ?>

          <?php if ( '' !== $wbg_buttons_html ) : ?>
          <div class="wbg-content-banner__buttons">
            <?php echo $wbg_buttons_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
          </div>
          <?php endif; ?>
        </div>
      </div>
    </div>
  </div>
</div>