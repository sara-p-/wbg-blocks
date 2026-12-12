<?php
/**
 * Blog - Single Header: front-end render.
 *
 * The header for a single post. Built for the Single Post template. It reads
 * the post from block context (postId), and falls back to the current post
 * in the loop.
 *
 * Settings
 * - showDate, showCategory, showAuthor, showReadTime, showExcerpt: show or
 *   hide each piece. The title always shows.
 * - Read time is the post's word count at 200 words per minute, rounded up
 *   (minimum 1). Change the rate with the `wbg_blog_read_time_wpm` filter.
 *
 * Top/bottom padding and background color come from WP's native block
 * supports. get_block_wrapper_attributes() adds their classes/styles.
 *
 * Markup
 * - .wbg-blog-single-header.alignfull: background, top/bottom padding,
 *   WP root padding left and right.
 *   Gets .has-image when the post has a featured image.
 *   - __wrapper: WP wide width.
 *     2 columns with a featured image, 1 without.
 *     - __content: __title (h1), __meta (date, category, author, read
 *       time, stacked), __excerpt.
 *     - __media: the featured image, square, max 537px wide.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (unused).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

/*
 * Post.
 * ------------------------------------------------------------------------ */

$wbg_post_id = ! empty( $block->context['postId'] ) ? (int) $block->context['postId'] : get_the_ID();
$wbg_post    = $wbg_post_id ? get_post( $wbg_post_id ) : null;

if ( ! $wbg_post ) {
	return;
}

/*
 * Attributes.
 * ------------------------------------------------------------------------ */

$wbg_show_date      = ! empty( $attributes['showDate'] );
$wbg_show_category  = ! empty( $attributes['showCategory'] );
$wbg_show_author    = ! empty( $attributes['showAuthor'] );
$wbg_show_read_time = ! empty( $attributes['showReadTime'] );
$wbg_show_excerpt   = ! empty( $attributes['showExcerpt'] );

/*
 * Content.
 * ------------------------------------------------------------------------ */

$wbg_title = get_the_title( $wbg_post );

// Categories.
$wbg_categories = $wbg_show_category ? get_the_category( $wbg_post->ID ) : array();

// Meta, stacked in this order: date, category, author, read time.
$wbg_meta = array();

if ( $wbg_show_date ) {
	$wbg_meta['date'] = sprintf(
		'<time datetime="%1$s">%2$s</time>',
		esc_attr( get_the_date( 'c', $wbg_post ) ),
		esc_html( get_the_date( '', $wbg_post ) )
	);
}

if ( ! empty( $wbg_categories ) ) {
	$wbg_category_links = array();
	foreach ( $wbg_categories as $wbg_category ) {
		$wbg_category_links[] = sprintf(
			'<a class="wbg-blog-single-header__category" href="%1$s">%2$s</a>',
			esc_url( get_category_link( $wbg_category ) ),
			esc_html( $wbg_category->name )
		);
	}
	$wbg_meta['category'] = implode( ', ', $wbg_category_links );
}

if ( $wbg_show_author ) {
	$wbg_author_id  = (int) $wbg_post->post_author;
	$wbg_author_name = get_the_author_meta( 'display_name', $wbg_author_id );

	if ( '' !== $wbg_author_name ) {
		$wbg_meta['author'] = sprintf(
			'<a href="%1$s">%2$s</a>',
			esc_url( get_author_posts_url( $wbg_author_id ) ),
			esc_html( $wbg_author_name )
		);
	}
}

if ( $wbg_show_read_time ) {
	$wbg_wpm   = max( 1, (int) apply_filters( 'wbg_blog_read_time_wpm', 200 ) );
	$wbg_text  = trim( wp_strip_all_tags( strip_shortcodes( $wbg_post->post_content ) ) );
	$wbg_words = '' === $wbg_text ? 0 : count( preg_split( '/\s+/u', $wbg_text, -1, PREG_SPLIT_NO_EMPTY ) );
	$wbg_mins  = max( 1, (int) ceil( $wbg_words / $wbg_wpm ) );

	$wbg_meta['read-time'] = esc_html(
		sprintf(
			/* translators: %s: number of minutes. */
			_n( '%s min read', '%s min read', $wbg_mins, 'wbg-blocks' ),
			number_format_i18n( $wbg_mins )
		)
	);
}

// Excerpt. WP builds one from the content if the post doesn't have one.
$wbg_excerpt = $wbg_show_excerpt ? get_the_excerpt( $wbg_post ) : '';

// Featured image.
$wbg_has_image = has_post_thumbnail( $wbg_post );
$wbg_image     = $wbg_has_image
	? get_the_post_thumbnail(
		$wbg_post,
		'large',
		array(
			'class'         => 'wbg-blog-single-header__img',
			'sizes'         => '(min-width: 900px) 537px, 100vw',
			'loading'       => false, // Above the fold.
			'fetchpriority' => 'high',
		)
	)
	: '';

$wbg_has_image = '' !== $wbg_image;

/*
 * Output.
 * ------------------------------------------------------------------------ */

$wbg_classes = array( 'wbg-blog-single-header', 'alignfull' );
if ( $wbg_has_image ) {
	$wbg_classes[] = 'has-image';
}

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => implode( ' ', $wbg_classes ),
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <div class="wbg-blog-single-header__wrapper">

    <div class="wbg-blog-single-header__content">

      <h1 class="wbg-blog-single-header__title"><?php echo wp_kses_post( $wbg_title ); ?></h1>

      <?php if ( ! empty( $wbg_meta ) ) : ?>
      <ul class="wbg-blog-single-header__meta">
        <?php foreach ( $wbg_meta as $wbg_key => $wbg_item ) : ?>
        <li
          class="wbg-blog-single-header__meta-item wbg-blog-single-header__meta-item--<?php echo esc_attr( $wbg_key ); ?>">
          <?php echo $wbg_item; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above. ?>
        </li>
        <?php endforeach; ?>
      </ul>
      <?php endif; ?>

      <?php if ( '' !== trim( $wbg_excerpt ) ) : ?>
      <p class="wbg-blog-single-header__excerpt"><?php echo esc_html( $wbg_excerpt ); ?></p>
      <?php endif; ?>

    </div>

    <?php if ( $wbg_has_image ) : ?>
    <div class="wbg-blog-single-header__media">
      <?php echo $wbg_image; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core image markup. ?>
    </div>
    <?php endif; ?>

  </div>
</div>