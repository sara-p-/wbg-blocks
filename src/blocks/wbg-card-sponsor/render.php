<?php
/**
 * Card - Sponsor: front-end render.
 *
 * Output order: optional p.fake--h6 heading, the image (inner block),
 * optional p text.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner blocks markup (core/image).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

$wbg_heading = isset( $attributes['heading'] ) ? trim( $attributes['heading'] ) : '';
$wbg_text    = isset( $attributes['text'] ) ? trim( $attributes['text'] ) : '';

$wbg_has_heading = '' !== trim( wp_strip_all_tags( $wbg_heading ) );
$wbg_has_text    = '' !== trim( wp_strip_all_tags( $wbg_text ) );

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => 'wbg-card-sponsor',
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <?php if ( $wbg_has_heading ) : ?>
  <p class="wbg-card-sponsor__heading fake--h6"><?php echo wp_kses_post( $wbg_heading ); ?></p>
  <?php endif; ?>

  <?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Inner blocks markup. ?>

  <?php if ( $wbg_has_text ) : ?>
  <p class="wbg-card-sponsor__text"><?php echo wp_kses_post( $wbg_text ); ?></p>
  <?php endif; ?>
</div>