<?php
/**
 * Popup: front-end render.
 *
 * Structure:
 * - A native <dialog> (closed by default) holds a close button and the
 *   inner blocks. view.js opens it with showModal() after the delay, unless
 *   this visitor already closed this version of the message.
 * - Block supports (colors, padding) go on the <dialog> itself, so they
 *   style the popup panel.
 * - Without JavaScript the dialog never opens, so nothing gets in the way.
 *
 * Accessibility: showModal() traps focus in the popup, makes the rest of the
 * page inert, and closes on Esc. The close button is a real <button> in a
 * method="dialog" form, and the dialog has an aria-label (the "Screen reader
 * label" setting). view.js returns focus to where it was when it closes.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (the inner blocks).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

// Switched off in the sidebar.
if ( isset( $attributes['enabled'] ) && ! $attributes['enabled'] ) {
	return;
}

// Nothing to show. Images count as content even without text.
if ( '' === trim( wp_strip_all_tags( (string) $content, true ) ) && false === stripos( (string) $content, '<img' ) ) {
	return;
}

$wbg_delay   = max( 0, (float) ( $attributes['delay'] ?? 1 ) );
$wbg_version = trim( (string) ( $attributes['version'] ?? '1' ) );
$wbg_label   = trim( (string) ( $attributes['label'] ?? '' ) );

if ( '' === $wbg_version ) {
	$wbg_version = '1';
}

if ( '' === $wbg_label ) {
	$wbg_label = __( 'Site announcement', 'wbg-blocks' );
}

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class'        => 'wbg-content-popup',
		'aria-label'   => $wbg_label,
		'data-version' => $wbg_version,
		'data-delay'   => (string) $wbg_delay,
	)
);
?>
<dialog <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <form method="dialog" class="wbg-content-popup__close-form">
    <button type="submit" class="wbg-content-popup__close" aria-label="<?php esc_attr_e( 'Close', 'wbg-blocks' ); ?>">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  </form>

  <?php // autofocus: focus starts on the message, not the close button, so screen readers read it first and no focus ring shows on open. ?>
  <div class="wbg-content-popup__content" tabindex="-1" autofocus>
    <?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
  </div>
</dialog>