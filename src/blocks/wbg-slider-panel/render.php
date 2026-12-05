<?php
/**
 * Slider - Panel: front-end render.
 *
 * Output:
 *   div.wbg-slider-panel
 *     div.__viewport
 *       button.__arrow--prev / --next   (mobile only, shown by view.js)
 *       div.__track                     (the three Slide - Panel blocks)
 *     div.__status                      (screen reader "Slide 2 of 3")
 *
 * The 2nd slide starts active: it gets the `is-active` class here, so the
 * starting state is right before view.js runs.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner blocks markup.
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

// Render each slide on its own so the starting slide can be marked.
$wbg_slides = array();
foreach ( $block->inner_blocks as $wbg_inner_block ) {
	if ( 'wbg-blocks/wbg-slide-panel' !== $wbg_inner_block->name ) {
		continue;
	}
	$wbg_slides[] = $wbg_inner_block->render();
}

$wbg_slide_count = count( $wbg_slides );
if ( 0 === $wbg_slide_count ) {
	return;
}

// The 2nd slide (index 1) starts active, or the only slide if there's one.
$wbg_active_index = min( 1, $wbg_slide_count - 1 );

$wbg_processor = new WP_HTML_Tag_Processor( $wbg_slides[ $wbg_active_index ] );
if ( $wbg_processor->next_tag( array( 'class_name' => 'wbg-slide-panel' ) ) ) {
	$wbg_processor->add_class( 'is-active' );
	if ( $wbg_processor->next_tag( array( 'class_name' => 'wbg-slide-panel__trigger' ) ) ) {
		$wbg_processor->set_attribute( 'aria-expanded', 'true' );
	}
}
$wbg_slides[ $wbg_active_index ] = $wbg_processor->get_updated_html();

$wbg_has_controls = $wbg_slide_count > 1;
$wbg_track_id     = wp_unique_id( 'wbg-slider-panel-track-' );

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class'                 => 'wbg-slider-panel',
		'data-wbg-slider-panel' => '',
		'data-active-index'     => (string) $wbg_active_index,
		/* translators: Screen reader status. Keep {current} and {total}. */
		'data-status-template'  => __( 'Slide {current} of {total}', 'wbg-blocks' ),
	)
);

$wbg_chevron_prev = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
$wbg_chevron_next = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <div class="wbg-slider-panel__viewport">
    <?php if ( $wbg_has_controls ) : ?>
    <button type="button" class="wbg-slider-panel__arrow wbg-slider-panel__arrow--prev"
      aria-controls="<?php echo esc_attr( $wbg_track_id ); ?>"
      aria-label="<?php esc_attr_e( 'Previous slide', 'wbg-blocks' ); ?>" data-wbg-slider-panel-prev>
      <?php echo $wbg_chevron_prev; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG. ?>
    </button>
    <button type="button" class="wbg-slider-panel__arrow wbg-slider-panel__arrow--next"
      aria-controls="<?php echo esc_attr( $wbg_track_id ); ?>"
      aria-label="<?php esc_attr_e( 'Next slide', 'wbg-blocks' ); ?>" data-wbg-slider-panel-next>
      <?php echo $wbg_chevron_next; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG. ?>
    </button>
    <?php endif; ?>

    <div id="<?php echo esc_attr( $wbg_track_id ); ?>" class="wbg-slider-panel__track" data-wbg-slider-panel-track>
      <?php echo implode( '', $wbg_slides ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- rendered inner blocks. ?>
    </div>
  </div>

  <?php if ( $wbg_has_controls ) : ?>
  <div class="wbg-slider-panel__status" aria-live="polite" aria-atomic="true" data-wbg-slider-panel-status></div>
  <?php endif; ?>
</div>