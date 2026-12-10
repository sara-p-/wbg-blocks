<?php
/**
 * Blog Posts: front-end render.
 *
 * A full-width grid of the posts on the blog page or an archive. The block
 * does not run its own query. It reads the main query WP has already built
 * for the page. On the blog page and post archives, the Blog Filters block's
 * URL parameters have already been applied to that query (see
 * includes/blog-filters.php). Pagination is the main query's pagination and
 * keeps the filter parameters.
 *
 * Renders on the blog page and on any archive (including custom post type
 * archives, which just don't get filters). Renders nothing on search pages;
 * the Search Results block handles those.
 *
 * Layout width (`layoutWidth`)
 * - standard (default): __wrapper is the WP wide width.
 * - wide: adds .layout--wide, and __wrapper is the theme.json
 *   settings.custom.layout.extra-wide width.
 *
 * Top/bottom padding, background color, background image and text color
 * come from WP's native block supports. get_block_wrapper_attributes() adds
 * the padding and color classes/styles, and WP adds the background image
 * styles to the outer div.
 *
 * Markup
 * - .wbg-blog-posts.alignfull: background, colors, top/bottom padding.
 *   - __wrapper: the posts. Width from the layout setting, with WP root
 *     padding left and right.
 *     - __summary: post count.
 *     - __list grid of __item cards (3 columns desktop, 2 tablet, 1 mobile).
 *     - __empty: shown when nothing matched, with a clear-filters link.
 *     - __pagination.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (unused).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

/*
 * Only render on the blog page or an archive.
 * ------------------------------------------------------------------------ */

if ( is_search() || ! ( is_home() || is_archive() ) ) {
	return;
}

global $wp_query;

/*
 * Attributes.
 * ------------------------------------------------------------------------ */

$wbg_is_wide = isset( $attributes['layoutWidth'] ) && 'wide' === $attributes['layoutWidth'];

/*
 * Posts.
 * ------------------------------------------------------------------------ */

$wbg_total = (int) $wp_query->found_posts;

$wbg_posts = array();
foreach ( (array) $wp_query->posts as $wbg_post ) {
	$wbg_post = get_post( $wbg_post );
	if ( $wbg_post ) {
		$wbg_posts[] = $wbg_post;
	}
}

// Default image for posts without a featured image. The path is relative to
// the uploads folder (/wp-content/uploads/), so it keeps working if the site
// moves to another domain. Other code can change it with the
// `wbg_blog_posts_default_image` filter (return '' to turn it off).
// When the file is in the Media Library, WP serves it at the right size
// with srcset; otherwise it's a plain <img>.
$wbg_default_image_path = apply_filters( 'wbg_blog_posts_default_image', '2026/10/2-col-example.webp' );
$wbg_default_image_url  = '';
$wbg_default_image_id   = 0;
if ( $wbg_default_image_path ) {
	$wbg_uploads           = wp_get_upload_dir();
	$wbg_default_image_url = trailingslashit( $wbg_uploads['baseurl'] ) . ltrim( $wbg_default_image_path, '/' );
	$wbg_default_image_id  = attachment_url_to_postid( $wbg_default_image_url );
}

// Filters in use, for the empty state's "clear filters" link.
$wbg_has_filters = function_exists( 'wbg_blog_filters_active' ) && ! empty( wbg_blog_filters_active() );
$wbg_clear_url   = $wbg_has_filters ? wbg_blog_filters_form_target()['clear'] : '';

$wbg_pagination = paginate_links(
	array(
		'mid_size'  => 1,
		'prev_text' => __( 'Previous', 'wbg-blocks' ),
		'next_text' => __( 'Next', 'wbg-blocks' ),
	)
);

/*
 * Output.
 * ------------------------------------------------------------------------ */

$wbg_classes = array( 'wbg-blog-posts', 'alignfull' );
if ( $wbg_is_wide ) {
	$wbg_classes[] = 'layout--wide';
}

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => implode( ' ', $wbg_classes ),
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <div class="wbg-blog-posts__wrapper">

    <p class="wbg-blog-posts__summary fake--h6" aria-live="polite">
      <?php
      printf(
        /* translators: %s: number of posts. */
        esc_html( _n( '%s post', '%s posts', $wbg_total, 'wbg-blocks' ) ),
        esc_html( number_format_i18n( $wbg_total ) )
      );
      ?>
    </p>

    <?php if ( empty( $wbg_posts ) ) : ?>
    <p class="wbg-blog-posts__empty">
      <?php if ( $wbg_has_filters ) : ?>
      <?php esc_html_e( 'No posts match these filters.', 'wbg-blocks' ); ?>
      <a href="<?php echo esc_url( $wbg_clear_url ); ?>"><?php esc_html_e( 'Clear filters', 'wbg-blocks' ); ?></a>
      <?php else : ?>
      <?php esc_html_e( 'No posts yet.', 'wbg-blocks' ); ?>
      <?php endif; ?>
    </p>
    <?php else : ?>

    <ul class="wbg-blog-posts__list">
      <?php
        foreach ( $wbg_posts as $wbg_post ) :
          $wbg_link       = get_permalink( $wbg_post );
          // Full title. Long ones are cut to 3 lines in CSS (style.scss).
          $wbg_title      = get_the_title( $wbg_post );
          $wbg_excerpt    = get_the_excerpt( $wbg_post );
          $wbg_categories = get_the_category( $wbg_post->ID );
          $wbg_category   = ! empty( $wbg_categories ) ? $wbg_categories[0] : null;
          $wbg_has_thumb  = has_post_thumbnail( $wbg_post );
          $wbg_image_args = array(
            'alt'     => '',
            'loading' => 'lazy',
          );
          ?>
      <li class="wbg-blog-posts__item">
        <?php if ( $wbg_has_thumb || $wbg_default_image_url ) : ?>
        <a class="wbg-blog-posts__thumb<?php echo $wbg_has_thumb ? '' : ' wbg-blog-posts__thumb--default'; ?>"
          href="<?php echo esc_url( $wbg_link ); ?>" tabindex="-1" aria-hidden="true">
          <?php
                if ( $wbg_has_thumb ) {
                  echo get_the_post_thumbnail( $wbg_post, 'medium_large', $wbg_image_args );
                } elseif ( $wbg_default_image_id ) {
                  echo wp_get_attachment_image( $wbg_default_image_id, 'medium_large', false, $wbg_image_args );
                } else {
                  printf(
                    '<img src="%s" alt="" loading="lazy" decoding="async">',
                    esc_url( $wbg_default_image_url )
                  );
                }
                ?>
        </a>
        <?php endif; ?>

        <div class="wbg-blog-posts__body">
          <p class="wbg-blog-posts__meta">
            <time
              datetime="<?php echo esc_attr( get_the_date( 'c', $wbg_post ) ); ?>"><?php echo esc_html( get_the_date( '', $wbg_post ) ); ?></time>
            <?php if ( $wbg_category ) : ?>
            <span class="wbg-blog-posts__meta-sep" aria-hidden="true">·</span>
            <a class="wbg-blog-posts__category"
              href="<?php echo esc_url( get_category_link( $wbg_category ) ); ?>"><?php echo esc_html( $wbg_category->name ); ?></a>
            <?php endif; ?>
          </p>

          <h3 class="wbg-blog-posts__title">
            <a href="<?php echo esc_url( $wbg_link ); ?>"><?php echo wp_kses_post( $wbg_title ); ?></a>
          </h3>

          <?php if ( $wbg_excerpt ) : ?>
          <p class="wbg-blog-posts__excerpt"><?php echo wp_kses_post( $wbg_excerpt ); ?></p>
          <?php endif; ?>
        </div>
      </li>
      <?php endforeach; ?>
    </ul>

    <?php if ( $wbg_pagination ) : ?>
    <nav class="wbg-blog-posts__pagination" aria-label="<?php esc_attr_e( 'Posts pages', 'wbg-blocks' ); ?>">
      <?php echo wp_kses_post( $wbg_pagination ); ?>
    </nav>
    <?php endif; ?>

    <?php endif; ?>

  </div>
</div>