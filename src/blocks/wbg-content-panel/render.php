<?php
/**
 * Content - Panel: front-end render.
 *
 * Output:
 *   div.wbg-content-panel.alignfull
 *     div.__wrapper           – wide width, root padding on the sides
 *       div.__content         – max 518px
 *         h6.__subheading     (optional)
 *         h2.__heading        (optional)
 *         p.__text            (optional)
 *         figure.__image      (optional)
 *         div.__buttons       (optional; button 2 uses the Outline style)
 *     div.__placeholder       – the Slider - Panel inner block. Absolutely
 *                               positioned over the right half on desktop
 *                               and tablet; below the content on mobile.
 *
 * Buttons
 * A button is only output when it has both text and a link. Buttons that
 * open in a new tab say so to screen readers.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner blocks markup (wbg-slider-panel).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

$wbg_subheading = isset( $attributes['subheading'] ) ? trim( $attributes['subheading'] ) : '';
$wbg_heading    = isset( $attributes['heading'] ) ? trim( $attributes['heading'] ) : '';
$wbg_text       = isset( $attributes['text'] ) ? trim( $attributes['text'] ) : '';

$wbg_has_subheading = '' !== trim( wp_strip_all_tags( $wbg_subheading ) );
$wbg_has_heading    = '' !== trim( wp_strip_all_tags( $wbg_heading ) );
$wbg_has_text       = '' !== trim( wp_strip_all_tags( $wbg_text ) );

// Image. Library images go through wp_get_attachment_image() for srcset/sizes;
// images inserted from a URL fall back to a plain <img>.
$wbg_image_id   = absint( $attributes['imageId'] ?? 0 );
$wbg_image_url  = $attributes['imageUrl'] ?? '';
$wbg_image_alt  = $attributes['imageAlt'] ?? '';
$wbg_image_html = '';

if ( $wbg_image_id ) {
	$wbg_image_html = wp_get_attachment_image(
		$wbg_image_id,
		'large',
		false,
		array(
			'class'    => 'wbg-content-panel__img',
			'alt'      => $wbg_image_alt,
			'decoding' => 'async',
		)
	);
}

if ( ! $wbg_image_html && $wbg_image_url ) {
	$wbg_image_html = sprintf(
		'<img class="wbg-content-panel__img" src="%1$s" alt="%2$s" decoding="async" loading="lazy" />',
		esc_url( $wbg_image_url ),
		esc_attr( $wbg_image_alt )
	);
}

// Buttons: only ones with both text and a link.
$wbg_buttons = array();
foreach ( array( 1, 2 ) as $wbg_number ) {
	$wbg_btn_text = isset( $attributes[ "button{$wbg_number}Text" ] ) ? trim( $attributes[ "button{$wbg_number}Text" ] ) : '';
	$wbg_btn_url  = $attributes[ "button{$wbg_number}Url" ] ?? '';

	if ( '' === trim( wp_strip_all_tags( $wbg_btn_text ) ) || '' === trim( $wbg_btn_url ) ) {
		continue;
	}

	$wbg_new_tab = ! empty( $attributes[ "button{$wbg_number}OpensInNewTab" ] );
	$wbg_rel     = array();
	if ( $wbg_new_tab ) {
		$wbg_rel[] = 'noreferrer';
		$wbg_rel[] = 'noopener';
	}
	if ( ! empty( $attributes[ "button{$wbg_number}Nofollow" ] ) ) {
		$wbg_rel[] = 'nofollow';
	}

	$wbg_buttons[] = array(
		'number' => $wbg_number,
		'text'   => $wbg_btn_text,
		'url'    => $wbg_btn_url,
		'target' => $wbg_new_tab ? '_blank' : '',
		'rel'    => implode( ' ', $wbg_rel ),
	);
}

// Core's button styles (and theme.json's outline variation) only load on
// pages with a core Button block, so load them for these buttons too.
if ( $wbg_buttons ) {
	wp_enqueue_style( 'wp-block-button' );
}

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => 'wbg-content-panel alignfull',
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <div class="wbg-content-panel__wrapper">
    <div class="wbg-content-panel__content">
      <?php if ( $wbg_has_subheading || $wbg_has_heading ) : ?>
      <div class="wbg-content-panel__header">
        <?php if ( $wbg_has_subheading ) : ?>
        <h6 class="wbg-content-panel__subheading"><?php echo wp_kses_post( $wbg_subheading ); ?></h6>
        <?php endif; ?>

        <?php if ( $wbg_has_heading ) : ?>
        <h2 class="wbg-content-panel__heading h2--alt"><?php echo wp_kses_post( $wbg_heading ); ?></h2>
        <?php endif; ?>
      </div>
      <?php endif; ?>

      <?php if ( $wbg_has_text ) : ?>
      <p class="wbg-content-panel__text"><?php echo wp_kses_post( $wbg_text ); ?></p>
      <?php endif; ?>

      <?php if ( $wbg_image_html ) : ?>
      <figure class="wbg-content-panel__image">
        <?php echo $wbg_image_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above / by core. ?>
      </figure>
      <?php endif; ?>

      <?php if ( $wbg_buttons ) : ?>
      <div class="wp-block-buttons wbg-content-panel__buttons">
        <?php foreach ( $wbg_buttons as $wbg_btn ) : ?>
        <div
          class="wp-block-button wbg-content-panel__button<?php echo 2 === $wbg_btn['number'] ? ' is-style-outline' : ''; ?>">
          <a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( $wbg_btn['url'] ); ?>"
            <?php if ( $wbg_btn['target'] ) : ?> target="<?php echo esc_attr( $wbg_btn['target'] ); ?>" <?php endif; ?>
            <?php if ( $wbg_btn['rel'] ) : ?> rel="<?php echo esc_attr( $wbg_btn['rel'] ); ?>" <?php endif; ?>>
            <?php echo wp_kses_post( $wbg_btn['text'] ); ?>
            <?php if ( $wbg_btn['target'] ) : ?>
            <span class="screen-reader-text"><?php esc_html_e( '(opens in a new tab)', 'wbg-blocks' ); ?></span>
            <?php endif; ?>
          </a>
        </div>
        <?php endforeach; ?>
      </div>
      <?php endif; ?>
    </div>
  </div>

  <?php if ( '' !== trim( $content ) ) : ?>
  <div class="wbg-content-panel__placeholder">
    <?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Inner blocks markup. ?>
  </div>
  <?php endif; ?>
</div>