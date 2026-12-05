<?php
/**
 * Slide - Panel: front-end render.
 *
 * Output:
 *   div.wbg-slide-panel
 *     div.__circle-row   – start line, circle (h3 heading, p subheading,
 *                          trigger button), end line
 *     div.__content      – paragraph inner blocks
 *
 * The content is always in the page, so screen readers read it in order.
 * It's only faded out visually until its circle is hovered, focused or
 * clicked. The trigger button covers the whole circle so keyboard and touch
 * users can show the content too.
 *
 * The parent Slider - Panel adds the `is-active` class and sets
 * aria-expanded="true" on the slide that starts active. view.js handles the
 * rest.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner blocks markup (core/paragraph).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

$wbg_heading    = isset( $attributes['heading'] ) ? trim( $attributes['heading'] ) : '';
$wbg_subheading = isset( $attributes['subheading'] ) ? trim( $attributes['subheading'] ) : '';

$wbg_has_heading    = '' !== trim( wp_strip_all_tags( $wbg_heading ) );
$wbg_has_subheading = '' !== trim( wp_strip_all_tags( $wbg_subheading ) );
$wbg_has_content    = '' !== trim( wp_strip_all_tags( $content ) );

$wbg_uid        = wp_unique_id( 'wbg-slide-panel-' );
$wbg_heading_id = $wbg_uid . '-heading';
$wbg_content_id = $wbg_uid . '-content';

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => 'wbg-slide-panel',
	)
);

// The trigger is named by the heading ("Phase 1"), so screen readers hear
// "Phase 1, button, collapsed/expanded".
if ( $wbg_has_heading ) {
	$wbg_trigger_label = sprintf( 'aria-labelledby="%s"', esc_attr( $wbg_heading_id ) );
} else {
	$wbg_trigger_label = sprintf( 'aria-label="%s"', esc_attr__( 'Show details', 'wbg-blocks' ) );
}
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
  data-wbg-slide-panel>
  <div class="wbg-slide-panel__circle-row">
    <span class="wbg-slide-panel__line wbg-slide-panel__line--start" aria-hidden="true"></span>

    <div class="wbg-slide-panel__circle">
      <?php if ( $wbg_has_heading ) : ?>
      <h3 id="<?php echo esc_attr( $wbg_heading_id ); ?>" class="wbg-slide-panel__heading">
        <?php echo wp_kses_post( $wbg_heading ); ?></h3>
      <?php endif; ?>

      <?php if ( $wbg_has_subheading ) : ?>
      <p class="wbg-slide-panel__subheading"><?php echo wp_kses_post( $wbg_subheading ); ?></p>
      <?php endif; ?>

      <?php if ( $wbg_has_content ) : ?>
      <button type="button" class="wbg-slide-panel__trigger"
        <?php echo $wbg_trigger_label; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above. ?>
        aria-controls="<?php echo esc_attr( $wbg_content_id ); ?>" aria-expanded="false"
        data-wbg-slide-panel-trigger></button>
      <?php endif; ?>
    </div>

    <span class="wbg-slide-panel__line wbg-slide-panel__line--end" aria-hidden="true"></span>
  </div>

  <?php if ( $wbg_has_content ) : ?>
  <div id="<?php echo esc_attr( $wbg_content_id ); ?>" class="wbg-slide-panel__content">
    <div class="wbg-slide-panel__content-inner">
      <?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Inner blocks markup. ?>
    </div>
  </div>
  <?php endif; ?>
</div>