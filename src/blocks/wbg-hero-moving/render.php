<?php
/**
 * Hero - Moving: front-end render.
 *
 * Structure:
 * - The block itself is the scroll track (tall, alignfull, root padding).
 * - __stage is sticky and fills the screen while the track scrolls past.
 * - __media holds the full-screen video. view.js shrinks it into the pill
 *   with clip-path + a transform, which keeps the work off the layout path.
 * - __wrapper is laid out as the finished state: an empty __pill (it only
 *   sets the frame's size and holds the overlapping image), the headings
 *   and text, then the buttons. Heading 1 shares a grid cell with heading 2
 *   and the text, so it sits just above the buttons, which never move.
 *
 * Accessibility: both headings are always in the DOM (they fade with
 * opacity, which screen readers ignore). The video and overlapping image
 * are decorative. A pause / play button covers WCAG 2.2.2.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (unused).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

$wbg_subheading = $attributes['subheading'] ?? '';
$wbg_heading1   = $attributes['heading1'] ?? '';
$wbg_heading2   = $attributes['heading2'] ?? '';
$wbg_text       = $attributes['text'] ?? '';

$wbg_has_content = static function ( $html ) {
	return '' !== trim( wp_strip_all_tags( (string) $html ) );
};

// Video: prefer the attachment's current URL, fall back to the stored one.
$wbg_video      = $attributes['video'] ?? array();
$wbg_video_id   = absint( $wbg_video['id'] ?? 0 );
$wbg_video_url  = $wbg_video['url'] ?? '';
$wbg_video_mime = $wbg_video['mime'] ?? '';

if ( $wbg_video_id ) {
	$wbg_attachment_url = wp_get_attachment_url( $wbg_video_id );

	if ( $wbg_attachment_url ) {
		$wbg_video_url  = $wbg_attachment_url;
		$wbg_video_mime = get_post_mime_type( $wbg_video_id ) ?: $wbg_video_mime;
	}
}

if ( '' === $wbg_video_mime || ! str_starts_with( $wbg_video_mime, 'video/' ) ) {
	$wbg_video_mime = 'video/mp4';
}

// Poster: a real <img> behind the video rather than the video's `poster`
// attribute, which can't be responsive. With srcset the browser picks a
// size that fits the screen, and fetchpriority="high" starts it early.
// This image is usually the page's LCP element.
//
// The video stays transparent until it is actually playing (view.js adds
// .is-video-playing), so the poster also shows whenever the video doesn't
// play: reduced motion, data saver, or autoplay refused.
//
// `skip-lazy` tells lazy-load plugins (EWWW, WP Rocket and others) to leave
// it alone.
$wbg_poster     = $attributes['poster'] ?? array();
$wbg_poster_id  = absint( $wbg_poster['id'] ?? 0 );
$wbg_poster_tag = '';

if ( $wbg_poster_id ) {
	$wbg_poster_meta  = wp_get_attachment_metadata( $wbg_poster_id );
	$wbg_poster_w     = absint( $wbg_poster_meta['width'] ?? 0 );
	$wbg_poster_h     = absint( $wbg_poster_meta['height'] ?? 0 );
	$wbg_poster_sizes = '100vw';

	// The poster covers the full-screen stage. On screens taller than its
	// proportions (phones), it is cropped at the sides, so it is drawn wider
	// than the screen: the screen height times its aspect ratio.
	if ( $wbg_poster_w && $wbg_poster_h ) {
		$wbg_poster_sizes = sprintf(
			'(max-aspect-ratio: %1$d/%2$d) %3$.2fvh, 100vw',
			$wbg_poster_w,
			$wbg_poster_h,
			100 * $wbg_poster_w / $wbg_poster_h
		);
	}

	$wbg_poster_tag = wp_get_attachment_image(
		$wbg_poster_id,
		'full',
		false,
		array(
			'alt'           => '',
			'class'         => 'wbg-hero-moving__poster skip-lazy',
			'sizes'         => $wbg_poster_sizes,
			'loading'       => 'eager',
			'fetchpriority' => 'high',
		)
	);
}

if ( '' === $wbg_poster_tag && ! empty( $wbg_poster['url'] ) ) {
	$wbg_poster_tag = sprintf(
		'<img class="wbg-hero-moving__poster skip-lazy" src="%s" alt="" loading="eager" fetchpriority="high" />',
		esc_url( $wbg_poster['url'] )
	);
}

// Overlapping image: decorative, so alt is always empty. It is shown at a
// fixed 341 × 262 (180 × 138 on small screens); sizes lets the browser
// pick a 2x source from srcset.
$wbg_image     = $attributes['overlapImage'] ?? array();
$wbg_image_id  = absint( $wbg_image['id'] ?? 0 );
$wbg_image_tag = '';

if ( $wbg_image_id ) {
	$wbg_image_tag = wp_get_attachment_image(
		$wbg_image_id,
		'large',
		false,
		array(
			'alt'           => '',
			'class'         => 'wbg-hero-moving__overlap-img',
			'sizes'         => '(max-width: 781px) 180px, 341px',
			'loading'       => 'lazy',
			'decoding'      => 'async',
			'fetchpriority' => 'low',
		)
	);
} elseif ( ! empty( $wbg_image['url'] ) ) {
	$wbg_image_tag = sprintf(
		'<img class="wbg-hero-moving__overlap-img" src="%s" alt="" loading="lazy" decoding="async" />',
		esc_url( $wbg_image['url'] )
	);
}

// Buttons are rendered through core/button so the theme's button styles
// and button 2's "outline-light" style variation (from the theme) load
// exactly as they do for a core Buttons block, numbered class included.
$wbg_button_markup = '';

foreach ( array( 'button1' => '', 'button2' => 'is-style-outline-light' ) as $wbg_key => $wbg_style ) {
	$wbg_button = $attributes[ $wbg_key ] ?? array();
	$wbg_label  = trim( wp_strip_all_tags( (string) ( $wbg_button['text'] ?? '' ) ) );
	$wbg_url    = trim( (string) ( $wbg_button['url'] ?? '' ) );

	if ( '' === $wbg_label || '' === $wbg_url ) {
		continue;
	}

	$wbg_link_attributes = sprintf( ' href="%s"', esc_url( $wbg_url ) );

	if ( ! empty( $wbg_button['opensInNewTab'] ) ) {
		$wbg_link_attributes .= ' target="_blank" rel="noreferrer noopener"';
	}

	$wbg_button_markup .= sprintf(
		'<!-- wp:button %1$s --><div class="wp-block-button%2$s"><a class="wp-block-button__link wp-element-button"%3$s>%4$s</a></div><!-- /wp:button -->',
		$wbg_style ? wp_json_encode( array( 'className' => $wbg_style ) ) : '',
		$wbg_style ? ' ' . $wbg_style : '',
		$wbg_link_attributes,
		esc_html( $wbg_label )
	);
}

$wbg_buttons_html = '';

if ( '' !== $wbg_button_markup ) {
	$wbg_buttons_html = do_blocks(
		'<!-- wp:buttons {"className":"wbg-hero-moving__buttons","layout":{"type":"flex","justifyContent":"center"}} -->'
		. '<div class="wp-block-buttons wbg-hero-moving__buttons">' . $wbg_button_markup . '</div>'
		. '<!-- /wp:buttons -->'
	);
}

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => 'wbg-hero-moving alignfull is-scroll-animated',
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <div class="wbg-hero-moving__stage">
    <div class="wbg-hero-moving__media" aria-hidden="true">
      <?php echo $wbg_poster_tag; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>

      <?php if ( '' !== $wbg_video_url ) : ?>
      <?php // preload="none": nothing downloads until view.js starts the video, after the poster has loaded. ?>
      <video class="wbg-hero-moving__video" muted loop playsinline preload="none" disablepictureinpicture
        disableremoteplayback>
        <source src="<?php echo esc_url( $wbg_video_url ); ?>" type="<?php echo esc_attr( $wbg_video_mime ); ?>" />
      </video>
      <?php endif; ?>
    </div>

    <?php if ( $wbg_has_content( $wbg_subheading ) ) : ?>
    <p class="wbg-hero-moving__subheading fake--h6"><?php echo wp_kses_post( $wbg_subheading ); ?></p>
    <?php endif; ?>

    <div class="wbg-hero-moving__wrapper">
      <div class="wbg-hero-moving__pill">
        <?php if ( '' !== $wbg_image_tag ) : ?>
        <div class="wbg-hero-moving__overlap" aria-hidden="true">
          <?php echo $wbg_image_tag; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
        </div>
        <?php endif; ?>
      </div>

      <div class="wbg-hero-moving__body">
        <?php if ( $wbg_has_content( $wbg_heading1 ) ) : ?>
        <div class="wbg-hero-moving__intro">
          <h1 class="wp-block-heading wbg-hero-moving__heading1"><?php echo wp_kses_post( $wbg_heading1 ); ?></h1>
        </div>
        <?php endif; ?>

        <?php if ( $wbg_has_content( $wbg_heading2 ) || $wbg_has_content( $wbg_text ) ) : ?>
        <div class="wbg-hero-moving__outro">
          <?php if ( $wbg_has_content( $wbg_heading2 ) ) : ?>
          <h2 class="wp-block-heading wbg-hero-moving__heading2 fake--h1"><?php echo wp_kses_post( $wbg_heading2 ); ?>
          </h2>
          <?php endif; ?>

          <?php if ( $wbg_has_content( $wbg_text ) ) : ?>
          <p class="wbg-hero-moving__text"><?php echo wp_kses_post( $wbg_text ); ?></p>
          <?php endif; ?>
        </div>
        <?php endif; ?>
      </div>

      <?php echo $wbg_buttons_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
    </div>

    <?php if ( '' !== $wbg_video_url ) : ?>
    <button type="button" class="wbg-hero-moving__toggle"
      aria-label="<?php esc_attr_e( 'Pause background video', 'wbg-blocks' ); ?>"
      data-label-pause="<?php esc_attr_e( 'Pause background video', 'wbg-blocks' ); ?>"
      data-label-play="<?php esc_attr_e( 'Play background video', 'wbg-blocks' ); ?>" hidden>
      <svg class="wbg-hero-moving__icon-pause" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <rect x="3" y="2" width="3.5" height="12" rx="1" />
        <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
      </svg>
      <svg class="wbg-hero-moving__icon-play" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z" />
      </svg>
    </button>
    <?php endif; ?>

    <div class="wbg-hero-moving__hint" aria-hidden="true"><?php esc_html_e( 'Scroll', 'wbg-blocks' ); ?></div>
  </div>
</div>