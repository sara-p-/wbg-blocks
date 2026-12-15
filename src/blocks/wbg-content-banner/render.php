<?php
/**
 * Content Banner: front-end render.
 *
 * Structure:
 * - The block (alignfull) holds a __viewport, which clips the moving __track.
 * - __track holds one __set, which holds one __group: the h2 and the button.
 *   view.js repeats the group until a set is wider than the screen, copies
 *   the set, and slides the track left by one set's width on a loop.
 * - Without view.js running (no JavaScript, reduced motion, or a small
 *   screen), only the original group shows: centred, and stacked on small
 *   screens.
 *
 * Accessibility: the copies view.js makes are aria-hidden and their links
 * have tabindex="-1", so screen readers and keyboard users meet the heading
 * and button once. Mouse and touch users can click any copy. The
 * pause / play button (WCAG 2.2.2) comes first in the markup, so keyboard
 * users reach it before the moving content. view.js unhides it.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (unused).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

$wbg_heading = $attributes['heading'] ?? '';
$wbg_button  = $attributes['button'] ?? array();

$wbg_has_content = static function ( $html ) {
	return '' !== trim( wp_strip_all_tags( (string) $html ) );
};

// The button is rendered through core/button, so the theme's button styles
// and core's button stylesheet load as they do for a core Button block. It
// only shows when it has both text and a link.
$wbg_button_html = '';
$wbg_label       = trim( wp_strip_all_tags( (string) ( $wbg_button['text'] ?? '' ) ) );
$wbg_url         = trim( (string) ( $wbg_button['url'] ?? '' ) );

if ( '' !== $wbg_label && '' !== $wbg_url ) {
	$wbg_link_attributes = sprintf( ' href="%s"', esc_url( $wbg_url ) );

	if ( ! empty( $wbg_button['opensInNewTab'] ) ) {
		$wbg_link_attributes .= ' target="_blank" rel="noreferrer noopener"';
	}

	$wbg_button_html = do_blocks(
		sprintf(
			'<!-- wp:button {"className":"wbg-content-banner__button"} --><div class="wp-block-button wbg-content-banner__button"><a class="wp-block-button__link wp-element-button"%1$s>%2$s</a></div><!-- /wp:button -->',
			$wbg_link_attributes,
			esc_html( $wbg_label )
		)
	);
}

// Nothing to show.
if ( ! $wbg_has_content( $wbg_heading ) && '' === $wbg_button_html ) {
	return;
}

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => 'wbg-content-banner alignfull is-marquee',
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

          <?php echo $wbg_button_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
        </div>
      </div>
    </div>
  </div>
</div>