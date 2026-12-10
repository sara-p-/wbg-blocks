<?php
/**
 * Search Results: front-end render.
 *
 * A full-width section that shows the site's search results. The block does
 * not run its own search. It reads the main query that WP has already built
 * for the ?s= URL. When Relevanssi is active it has already run on that
 * query, so its ranking, excerpts and highlighting come through here too.
 *
 * Two views (set up in includes/search-results.php):
 *
 * - Overview (/?s=orchid): the main query holds the top results in one
 *   batch. They're grouped by post type, groups in the order of their best
 *   match, results in each group in relevance order. Each group shows its
 *   best `perGroup` results and a "See all" link to its single-type view.
 *   No pagination.
 *
 * - Single type (/?s=orchid&wbg_type=event): the main query holds one post
 *   type, one page at a time. A flat grid with normal pagination and a link
 *   back to all results.
 *
 * Results without a featured image show a default image (see below).
 * Long titles and excerpts are cut off in CSS (style.scss), and view.js
 * shows the full title in a tooltip when a title is cut.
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
 * - .wbg-search-results.alignfull (+ .is-single-type in the single view)
 *   - __wrapper: width from the layout setting, WP root padding left/right.
 *     - __back: link back to all results (single view only).
 *     - __summary: result count and search term.
 *     - Overview: one __group per post type, each with a __group-header
 *       (__group-title + __see-all) and a __list grid of __item cards.
 *     - Single view: one __list grid, then __pagination.
 *     - __empty: shown when nothing matched.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (unused).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

/*
 * Only render on a search request.
 * ------------------------------------------------------------------------ */

if ( ! is_search() ) {
	return;
}

global $wp_query;

/*
 * Attributes.
 * ------------------------------------------------------------------------ */

$wbg_is_wide   = isset( $attributes['layoutWidth'] ) && 'wide' === $attributes['layoutWidth'];
$wbg_per_group = isset( $attributes['perGroup'] ) ? (int) $attributes['perGroup'] : 6;
$wbg_per_group = max( 1, min( 12, $wbg_per_group ) );

/*
 * View.
 * ------------------------------------------------------------------------ */

// Without includes/search-results.php the block still works: it shows the
// current page of results, grouped, with normal pagination and no
// "See all" links.
$wbg_has_views = function_exists( 'wbg_search_results_type' );
$wbg_type      = $wbg_has_views ? wbg_search_results_type() : '';
$wbg_is_single = '' !== $wbg_type;
$wbg_is_capped = $wbg_has_views && ! $wbg_is_single;

$wbg_search_term = get_search_query( false );
$wbg_total       = (int) $wp_query->found_posts;

$wbg_type_label = function ( $type ) {
	$object = get_post_type_object( $type );
	return $object ? $object->labels->name : $type;
};

/*
 * Results.
 * ------------------------------------------------------------------------ */

// Group by post type, keeping the order WP (or Relevanssi) returned them in.
$wbg_groups  = array();
$wbg_fetched = 0;
foreach ( (array) $wp_query->posts as $wbg_result ) {
	$wbg_result = get_post( $wbg_result );
	if ( ! $wbg_result ) {
		continue;
	}
	$wbg_groups[ $wbg_result->post_type ][] = $wbg_result;
	++$wbg_fetched;
}

// The overview's group counts are exact only when the batch held every
// result. Otherwise a type may have more results past the batch, so its
// "See all" link leaves the number out.
$wbg_counts_exact = $wbg_total <= $wbg_fetched;

$wbg_pagination = '';
if ( ! $wbg_is_capped ) {
	$wbg_pagination = paginate_links(
		array(
			'mid_size'  => 1,
			'prev_text' => __( 'Previous', 'wbg-blocks' ),
			'next_text' => __( 'Next', 'wbg-blocks' ),
		)
	);
}

// Default image for results without a featured image. The path is relative
// to the uploads folder (/wp-content/uploads/), so it keeps working if the
// site moves to another domain. Other code can change it with the
// `wbg_search_results_default_image` filter (return '' to turn it off).
// When the file is in the Media Library, WP serves it at the right size
// with srcset; otherwise it's a plain <img>.
$wbg_default_image_path = apply_filters( 'wbg_search_results_default_image', '2026/10/2-col-example.webp' );
$wbg_default_image_url  = '';
$wbg_default_image_id   = 0;
if ( $wbg_default_image_path ) {
	$wbg_uploads           = wp_get_upload_dir();
	$wbg_default_image_url = trailingslashit( $wbg_uploads['baseurl'] ) . ltrim( $wbg_default_image_path, '/' );
	$wbg_default_image_id  = attachment_url_to_postid( $wbg_default_image_url );
}

/*
 * One result card.
 * ------------------------------------------------------------------------ */

$wbg_render_item = function ( $result ) use ( $wbg_default_image_url, $wbg_default_image_id ) {
	$link = get_permalink( $result );

	// Relevanssi's highlighted title, if title highlighting is on.
	// Long titles are cut to 3 lines in CSS (style.scss).
	$title = ! empty( $result->post_highlighted_title )
		? $result->post_highlighted_title
		: get_the_title( $result );

	// Relevanssi's custom excerpt (with highlights) when that's on,
	// otherwise the normal WP excerpt. Cut to 5 lines in CSS.
	$excerpt = get_the_excerpt( $result );

	$has_thumb  = has_post_thumbnail( $result );
	$image_args = array(
		'alt'     => '',
		'loading' => 'lazy',
	);
	?>
<li class="wbg-search-results__item wbg-search-results__item--<?php echo esc_attr( $result->post_type ); ?>">
  <?php if ( $has_thumb || $wbg_default_image_url ) : ?>
  <a class="wbg-search-results__thumb<?php echo $has_thumb ? '' : ' wbg-search-results__thumb--default'; ?>"
    href="<?php echo esc_url( $link ); ?>" tabindex="-1" aria-hidden="true">
    <?php
				if ( $has_thumb ) {
					echo get_the_post_thumbnail( $result, 'medium_large', $image_args );
				} elseif ( $wbg_default_image_id ) {
					echo wp_get_attachment_image( $wbg_default_image_id, 'medium_large', false, $image_args );
				} else {
					printf(
						'<img src="%s" alt="" loading="lazy" decoding="async">',
						esc_url( $wbg_default_image_url )
					);
				}
				?>
  </a>
  <?php endif; ?>

  <div class="wbg-search-results__body">
    <h3 class="wbg-search-results__title">
      <a href="<?php echo esc_url( $link ); ?>"><?php echo wp_kses_post( $title ); ?></a>
    </h3>

    <?php if ( $excerpt ) : ?>
    <p class="wbg-search-results__excerpt"><?php echo wp_kses_post( $excerpt ); ?></p>
    <?php endif; ?>
  </div>
</li>
<?php
};

/*
 * Output.
 * ------------------------------------------------------------------------ */

$wbg_classes = array( 'wbg-search-results', 'alignfull' );
if ( $wbg_is_wide ) {
	$wbg_classes[] = 'layout--wide';
}
if ( $wbg_is_single ) {
	$wbg_classes[] = 'is-single-type';
}

$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => implode( ' ', $wbg_classes ),
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
  <div class="wbg-search-results__wrapper">

    <?php if ( $wbg_is_single ) : ?>
    <p class="wbg-search-results__back">
      <a href="<?php echo esc_url( wbg_search_results_overview_url( $wbg_search_term ) ); ?>">
        <span aria-hidden="true">&larr;</span>
        <?php esc_html_e( 'All results', 'wbg-blocks' ); ?>
      </a>
    </p>
    <?php endif; ?>

    <p class="wbg-search-results__summary fake--h5">
      <?php
      if ( $wbg_is_single ) {
        printf(
          /* translators: 1: number of results, 2: post type name (plural), 3: search term. */
          esc_html( _n( '%1$s result in %2$s for “%3$s”', '%1$s results in %2$s for “%3$s”', $wbg_total, 'wbg-blocks' ) ),
          esc_html( number_format_i18n( $wbg_total ) ),
          // Post type name in bold. The format string is escaped above;
          // this markup is added after, with the name itself escaped.
          '<strong class="wbg-search-results__summary-type">' . esc_html( $wbg_type_label( $wbg_type ) ) . '</strong>',
          esc_html( $wbg_search_term )
        );
      } elseif ( '' !== $wbg_search_term ) {
        printf(
          /* translators: 1: number of results, 2: search term. */
          esc_html( _n( '%1$s result for “%2$s”', '%1$s results for “%2$s”', $wbg_total, 'wbg-blocks' ) ),
          esc_html( number_format_i18n( $wbg_total ) ),
          esc_html( $wbg_search_term )
        );
      } else {
        printf(
          /* translators: %s: number of results. */
          esc_html( _n( '%s result', '%s results', $wbg_total, 'wbg-blocks' ) ),
          esc_html( number_format_i18n( $wbg_total ) )
        );
      }
      ?>
    </p>

    <?php if ( empty( $wbg_groups ) ) : ?>
    <p class="wbg-search-results__empty">
      <?php esc_html_e( 'Nothing matched. Try a different word or a plant’s common name.', 'wbg-blocks' ); ?>
    </p>

    <?php elseif ( $wbg_is_single ) : ?>

    <ul class="wbg-search-results__list">
      <?php
        foreach ( $wbg_groups as $wbg_results ) {
          foreach ( $wbg_results as $wbg_result ) {
            $wbg_render_item( $wbg_result );
          }
        }
        ?>
    </ul>

    <?php else : ?>

    <?php
      foreach ( $wbg_groups as $wbg_group_type => $wbg_results ) :
        $wbg_count    = count( $wbg_results );
        $wbg_label    = $wbg_type_label( $wbg_group_type );
        $wbg_shown    = $wbg_is_capped ? array_slice( $wbg_results, 0, $wbg_per_group ) : $wbg_results;
        $wbg_see_all  = $wbg_is_capped && ( $wbg_count > $wbg_per_group || ! $wbg_counts_exact );
        ?>
    <section class="wbg-search-results__group wbg-search-results__group--<?php echo esc_attr( $wbg_group_type ); ?>">
      <div class="wbg-search-results__group-header">
        <h2 class="wbg-search-results__group-title"><?php echo esc_html( $wbg_label ); ?></h2>

        <?php if ( $wbg_see_all ) : ?>
        <a class="wbg-search-results__see-all"
          href="<?php echo esc_url( wbg_search_results_type_url( $wbg_search_term, $wbg_group_type ) ); ?>">
          <?php
                // Post type name in bold, as in the results count.
                $wbg_label_html = '<strong class="wbg-search-results__see-all-type">' . esc_html( $wbg_label ) . '</strong>';

                if ( $wbg_counts_exact ) {
                  printf(
                    /* translators: 1: number of results, 2: post type name (plural). */
                    esc_html__( 'See all %1$s %2$s', 'wbg-blocks' ),
                    esc_html( number_format_i18n( $wbg_count ) ),
                    $wbg_label_html // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- name escaped above.
                  );
                } else {
                  printf(
                    /* translators: %s: post type name (plural). */
                    esc_html__( 'See all %s', 'wbg-blocks' ),
                    $wbg_label_html // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- name escaped above.
                  );
                }
                ?>
          <span aria-hidden="true">&rarr;</span>
        </a>
        <?php endif; ?>
      </div>

      <ul class="wbg-search-results__list">
        <?php
            foreach ( $wbg_shown as $wbg_result ) {
              $wbg_render_item( $wbg_result );
            }
            ?>
      </ul>
    </section>
    <?php endforeach; ?>

    <?php endif; ?>

    <?php if ( $wbg_pagination && ! empty( $wbg_groups ) ) : ?>
    <nav class="wbg-search-results__pagination"
      aria-label="<?php esc_attr_e( 'Search results pages', 'wbg-blocks' ); ?>">
      <?php echo wp_kses_post( $wbg_pagination ); ?>
    </nav>
    <?php endif; ?>

  </div>
</div>