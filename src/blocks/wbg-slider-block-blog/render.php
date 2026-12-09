<?php
/**
 * Slider - Block - Blog: front-end render.
 *
 * Same markup as Slider - Block - Post, but the slides are blog posts.
 *
 * Query
 * Builds a WP_Query from the block's settings (categories/tags, number of
 * posts, order, offset, exclude current post). The one Slide - Block - Blog
 * inner block is the template: it's rendered once per post, with the post
 * passed in through block context (postId / postType), the same way core's
 * Post Template block does it.
 *
 * Markup
 * - __header: optional heading + text, in one column (heading above text)
 *   or two (heading left, text right), depending on headingType.
 * - __viewport / __track: the slides, in a horizontally scrolling row.
 * - Arrows, then the __controls row (2+ slides only): dots, plus the
 *   Play/Pause button when Autoplay is on. Then the optional button.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Unused: the slide block is rendered per post below.
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

/*
 * Debug note.
 * When the slider has nothing to show, logged-in editors get an HTML
 * comment in the page source saying why. Visitors see nothing.
 * ------------------------------------------------------------------------ */

$wbg_debug = static function ( $message ) {
	if ( current_user_can( 'edit_posts' ) ) {
		echo "\n<!-- wbg-slider-block-blog: " . esc_html( $message ) . " -->\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	}
};

/*
 * Query settings.
 * ------------------------------------------------------------------------ */

// Post types the slider can show. The slide block uses the same filter.
$wbg_post_types = array_values( (array) apply_filters( 'wbg_slider_block_blog_post_types', array( 'post' ) ) );
if ( empty( $wbg_post_types ) ) {
	$wbg_debug( 'no post types allowed (check the wbg_slider_block_blog_post_types filter).' );
	return;
}

$wbg_post_type = isset( $attributes['postType'] ) && in_array( $attributes['postType'], $wbg_post_types, true )
	? $attributes['postType']
	: $wbg_post_types[0];

$wbg_per_page = isset( $attributes['perPage'] ) ? (int) $attributes['perPage'] : 6;
$wbg_per_page = max( 1, min( 20, $wbg_per_page ) ); // Same cap as edit.js.

$wbg_offset = isset( $attributes['offset'] ) ? max( 0, (int) $attributes['offset'] ) : 0;

$wbg_orderby = isset( $attributes['orderBy'] ) && in_array( $attributes['orderBy'], array( 'date', 'title', 'modified', 'rand' ), true )
	? $attributes['orderBy']
	: 'date';

$wbg_order = isset( $attributes['order'] ) && 'asc' === $attributes['order'] ? 'ASC' : 'DESC';

$wbg_exclude_current = ! isset( $attributes['excludeCurrent'] ) || (bool) $attributes['excludeCurrent'];

$wbg_tax_terms = isset( $attributes['taxQuery'] ) && is_array( $attributes['taxQuery'] ) ? $attributes['taxQuery'] : array();

/*
 * Query.
 * ------------------------------------------------------------------------ */

// One clause per taxonomy: a post must match every taxonomy that has terms,
// and any one of the terms within it. Taxonomies the post type doesn't use
// are skipped.
$wbg_tax_query = array();
foreach ( $wbg_tax_terms as $wbg_taxonomy => $wbg_term_ids ) {
	if ( ! is_string( $wbg_taxonomy ) || ! is_array( $wbg_term_ids ) || ! is_object_in_taxonomy( $wbg_post_type, $wbg_taxonomy ) ) {
		continue;
	}

	$wbg_term_ids = array_values( array_filter( array_map( 'absint', $wbg_term_ids ) ) );
	if ( empty( $wbg_term_ids ) ) {
		continue;
	}

	$wbg_tax_query[] = array(
		'taxonomy'         => $wbg_taxonomy,
		'field'            => 'term_id',
		'terms'            => $wbg_term_ids,
		'operator'         => 'IN',
		'include_children' => false, // Matches the editor preview (REST API).
	);
}

$wbg_query_args = array(
	'post_type'           => $wbg_post_type,
	'post_status'         => 'publish',
	'has_password'        => false,
	'posts_per_page'      => $wbg_per_page,
	'offset'              => $wbg_offset,
	'orderby'             => $wbg_orderby,
	'order'               => $wbg_order,
	'ignore_sticky_posts' => true,
	'no_found_rows'       => true,
);

if ( $wbg_tax_query ) {
	$wbg_query_args['tax_query'] = array_merge( array( 'relation' => 'AND' ), $wbg_tax_query ); // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
}

if ( $wbg_exclude_current && is_singular() ) {
	$wbg_query_args['post__not_in'] = array( get_queried_object_id() ); // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.PostNotIn_post__not_in
}

$wbg_query_args = apply_filters( 'wbg_slider_block_blog_query_args', $wbg_query_args, $attributes, $block );

$wbg_query = new WP_Query( $wbg_query_args );
if ( ! $wbg_query->have_posts() ) {
	$wbg_debug(
		sprintf(
			'the query found no posts. Post type %1$s (registered: %2$s), offset %3$d, %4$d category/tag filter(s).',
			$wbg_post_type,
			post_type_exists( $wbg_post_type ) ? 'yes' : 'NO',
			$wbg_offset,
			count( $wbg_tax_query )
		)
	);
	return;
}

/*
 * Slides: render the slide block once per post.
 * ------------------------------------------------------------------------ */

// The slide block saved inside this one.
$wbg_slide_block = null;
foreach ( $block->parsed_block['innerBlocks'] as $wbg_inner_block ) {
	if ( 'wbg-blocks/wbg-slide-block-blog' === $wbg_inner_block['blockName'] ) {
		$wbg_slide_block = $wbg_inner_block;
		break;
	}
}

// Fallback, so the slider still works if the slide block is missing.
if ( null === $wbg_slide_block ) {
	$wbg_slide_block = array(
		'blockName'    => 'wbg-blocks/wbg-slide-block-blog',
		'attrs'        => array(),
		'innerBlocks'  => array(),
		'innerHTML'    => '',
		'innerContent' => array(),
	);
}

$wbg_slides = array();
while ( $wbg_query->have_posts() ) {
	$wbg_query->the_post();

	$wbg_slide_html = (
		new WP_Block(
			$wbg_slide_block,
			array(
				'postId'   => get_the_ID(),
				'postType' => get_post_type(),
			)
		)
	)->render();

	if ( '' !== trim( $wbg_slide_html ) ) {
		$wbg_slides[] = $wbg_slide_html;
	}
}
wp_reset_postdata();

if ( empty( $wbg_slides ) ) {
	$wbg_debug(
		sprintf(
			'the query found %d post(s), but the Slide - Block - Blog block rendered nothing for them (registered: %s).',
			$wbg_query->post_count,
			WP_Block_Type_Registry::get_instance()->is_registered( 'wbg-blocks/wbg-slide-block-blog' ) ? 'yes' : 'NO'
		)
	);
	return;
}

$wbg_slide_count = count( $wbg_slides );

// Give each slide its carousel semantics: role="group", "slide", "1 of 5".
foreach ( $wbg_slides as $wbg_index => $wbg_slide_html ) {
	$wbg_processor = new WP_HTML_Tag_Processor( $wbg_slide_html );

	if ( $wbg_processor->next_tag() ) {
		$wbg_processor->set_attribute( 'role', 'group' );
		$wbg_processor->set_attribute( 'aria-roledescription', __( 'slide', 'wbg-blocks' ) );
		$wbg_processor->set_attribute(
			'aria-label',
			/* translators: 1: current slide number, 2: total number of slides. */
			sprintf( __( '%1$d of %2$d', 'wbg-blocks' ), $wbg_index + 1, $wbg_slide_count )
		);
		$wbg_processor->set_attribute( 'data-wbg-slider-block-blog-slide', '' );
		$wbg_slides[ $wbg_index ] = $wbg_processor->get_updated_html();
	}
}

$wbg_slides_html = implode( '', $wbg_slides );

/*
 * Heading + text.
 * ------------------------------------------------------------------------ */

$wbg_heading_type = $attributes['headingType'] ?? '1-col';
$wbg_heading_type = in_array( $wbg_heading_type, array( '1-col', '2-col' ), true ) ? $wbg_heading_type : '1-col';

/**
 * Returns true when a rich text value has visible text (not just tags,
 * whitespace or &nbsp;).
 */
$wbg_has_visible_text = static function ( $value ) {
	return '' !== trim(
		str_replace( array( '&nbsp;', "\xC2\xA0" ), ' ', wp_strip_all_tags( (string) $value ) )
	);
};

// Heading: only bold, italic and line breaks are allowed through.
$wbg_heading = wp_kses(
	(string) ( $attributes['heading'] ?? '' ),
	array(
		'strong' => array(),
		'em'     => array(),
		'br'     => array(),
	)
);

// Text: the paragraph's default formats (bold, italic, links, etc.).
$wbg_text = wp_kses_post( (string) ( $attributes['text'] ?? '' ) );

$wbg_autoplay     = 'autoplay' === ( $attributes['autoplay'] ?? 'static' );
$wbg_button_text  = $attributes['button-text'] ?? '';
$wbg_button_link  = $attributes['button-link'] ?? '';
$wbg_new_tab      = ! empty( $attributes['button-opens-in-new-tab'] );
$wbg_nofollow     = ! empty( $attributes['button-nofollow'] );
$wbg_has_heading  = $wbg_has_visible_text( $wbg_heading );
$wbg_has_text     = $wbg_has_visible_text( $wbg_text );
$wbg_has_button   = $wbg_has_visible_text( $wbg_button_text ) && '' !== $wbg_button_link;
$wbg_has_controls = $wbg_slide_count > 1;

$wbg_uid        = wp_unique_id( 'wbg-slider-block-blog-' );
$wbg_track_id   = $wbg_uid . '-track';
$wbg_heading_id = $wbg_uid . '-heading';

// Heading + text classes (alignment uses WordPress' own has-text-align-* classes).
$wbg_heading_classes = array( 'wp-block-heading', 'wbg-slider-block-blog__heading' );
if ( ! empty( $attributes['headingAlign'] ) ) {
	$wbg_heading_classes[] = 'has-text-align-' . sanitize_html_class( $attributes['headingAlign'] );
}

$wbg_text_classes = array( 'wbg-slider-block-blog__text' );
if ( ! empty( $attributes['textAlign'] ) ) {
	$wbg_text_classes[] = 'has-text-align-' . sanitize_html_class( $attributes['textAlign'] );
}

$wbg_heading_html = $wbg_has_heading
	? sprintf(
		'<h2 id="%1$s" class="%2$s">%3$s</h2>',
		esc_attr( $wbg_heading_id ),
		esc_attr( implode( ' ', $wbg_heading_classes ) ),
		$wbg_heading // Sanitized with wp_kses() above.
	)
	: '';

$wbg_text_html = $wbg_has_text
	? sprintf(
		'<p class="%1$s">%2$s</p>',
		esc_attr( implode( ' ', $wbg_text_classes ) ),
		$wbg_text // Sanitized with wp_kses_post() above.
	)
	: '';

/*
 * Wrapper (background color, text color and padding supports are applied here).
 * ------------------------------------------------------------------------ */

$wbg_wrapper_args = array(
	'class'                      => 'wbg-slider-block-blog alignfull',
	'aria-roledescription'       => __( 'carousel', 'wbg-blocks' ),
	'data-wbg-slider-block-blog' => '',
	'data-autoplay'              => $wbg_autoplay ? 'true' : 'false',
	/* translators: Screen reader status. Keep {current} and {total}. */
	'data-status-template'       => __( 'Slide {current} of {total}', 'wbg-blocks' ),
);

if ( $wbg_has_heading ) {
	$wbg_wrapper_args['aria-labelledby'] = $wbg_heading_id;
} else {
	$wbg_wrapper_args['aria-label'] = __( 'Slider', 'wbg-blocks' );
}

$wbg_wrapper_attributes = get_block_wrapper_attributes( $wbg_wrapper_args );

// Button link attributes.
$wbg_link_attrs = '';
if ( $wbg_has_button ) {
	$wbg_link_attrs = sprintf( ' href="%s"', esc_url( $wbg_button_link ) );

	$wbg_rel = array();
	if ( $wbg_new_tab ) {
		$wbg_link_attrs .= ' target="_blank"';
		$wbg_rel[]       = 'noreferrer';
		$wbg_rel[]       = 'noopener';
	}
	if ( $wbg_nofollow ) {
		$wbg_rel[] = 'nofollow';
	}
	if ( $wbg_rel ) {
		$wbg_link_attrs .= sprintf( ' rel="%s"', esc_attr( implode( ' ', $wbg_rel ) ) );
	}
}

$wbg_chevron_prev = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
$wbg_chevron_next = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// phpcs:disable WordPress.Security.EscapeOutput.OutputNotEscaped -- Wrapper escaped by get_block_wrapper_attributes(); heading/text/link attributes built and escaped above; static SVGs; $wbg_slides_html is rendered slide blocks.
?>
<section <?php echo $wbg_wrapper_attributes; ?>>
  <?php if ( $wbg_has_heading || $wbg_has_text ) : ?>
  <div class="wbg-slider-block-blog__header">
    <div class="wbg-slider-block-blog__row wbg-slider-block-blog__row--<?php echo esc_attr( $wbg_heading_type ); ?>">
      <?php if ( '2-col' === $wbg_heading_type ) : ?>
      <div class="wbg-slider-block-blog__col">
        <?php echo $wbg_heading_html; ?>
      </div>
      <div class="wbg-slider-block-blog__col">
        <?php echo $wbg_text_html; ?>
      </div>
      <?php else : ?>
      <div class="wbg-slider-block-blog__col">
        <?php echo $wbg_heading_html; ?>
        <?php echo $wbg_text_html; ?>
      </div>
      <?php endif; ?>
    </div>
  </div>
  <?php endif; ?>

  <div class="wbg-slider-block-blog__viewport" data-wbg-slider-block-blog-viewport>
    <?php if ( $wbg_has_controls ) : ?>
    <button type="button" class="wbg-slider-block-blog__arrow wbg-slider-block-blog__arrow--prev"
      aria-controls="<?php echo esc_attr( $wbg_track_id ); ?>"
      aria-label="<?php esc_attr_e( 'Previous slide', 'wbg-blocks' ); ?>" aria-disabled="true"
      data-wbg-slider-block-blog-prev>
      <?php echo $wbg_chevron_prev; ?>
    </button>
    <button type="button" class="wbg-slider-block-blog__arrow wbg-slider-block-blog__arrow--next"
      aria-controls="<?php echo esc_attr( $wbg_track_id ); ?>"
      aria-label="<?php esc_attr_e( 'Next slide', 'wbg-blocks' ); ?>" data-wbg-slider-block-blog-next>
      <?php echo $wbg_chevron_next; ?>
    </button>
    <?php endif; ?>

    <div id="<?php echo esc_attr( $wbg_track_id ); ?>" class="wbg-slider-block-blog__track"
      data-wbg-slider-block-blog-track>
      <?php echo $wbg_slides_html; ?>
    </div>
  </div>

  <?php if ( $wbg_has_controls ) : ?>
  <div class="wbg-slider-block-blog__controls">
    <div class="wbg-slider-block-blog__dots" role="group"
      aria-label="<?php esc_attr_e( 'Choose a slide', 'wbg-blocks' ); ?>">
      <?php for ( $wbg_i = 1; $wbg_i <= $wbg_slide_count; $wbg_i++ ) : ?>
      <button type="button" class="wbg-slider-block-blog__dot" aria-controls="<?php echo esc_attr( $wbg_track_id ); ?>"
        <?php /* translators: %d: slide number. */ ?>
        aria-label="<?php echo esc_attr( sprintf( __( 'Go to slide %d', 'wbg-blocks' ), $wbg_i ) ); ?>"
        <?php echo 1 === $wbg_i ? 'aria-current="true"' : ''; ?> data-wbg-slider-block-blog-dot></button>
      <?php endfor; ?>
    </div>

    <?php if ( $wbg_autoplay ) : ?>
    <?php
				// Play/pause (WCAG 2.2.2). The visible text is the accessible
				// name; view.js swaps it between the two labels below.
				?>
    <button type="button" class="wbg-slider-block-blog__toggle" aria-controls="<?php echo esc_attr( $wbg_track_id ); ?>"
      data-wbg-slider-block-blog-toggle data-wbg-slider-block-blog-playing
      data-label-pause="<?php esc_attr_e( 'Pause', 'wbg-blocks' ); ?>"
      data-label-play="<?php esc_attr_e( 'Play', 'wbg-blocks' ); ?>">
      <svg class="wbg-slider-block-blog__toggle-icon wbg-slider-block-blog__toggle-icon--pause" aria-hidden="true"
        focusable="false" viewBox="0 0 24 24">
        <rect x="5" y="4" width="4" height="16" fill="currentColor" />
        <rect x="15" y="4" width="4" height="16" fill="currentColor" />
      </svg>
      <svg class="wbg-slider-block-blog__toggle-icon wbg-slider-block-blog__toggle-icon--play" aria-hidden="true"
        focusable="false" viewBox="0 0 24 24">
        <path d="M6 4l14 8-14 8z" fill="currentColor" />
      </svg>
      <span class="wbg-slider-block-blog__toggle-label"
        data-wbg-slider-block-blog-toggle-label><?php esc_html_e( 'Pause', 'wbg-blocks' ); ?></span>
    </button>
    <?php endif; ?>
  </div>

  <div class="wbg-slider-block-blog__status" aria-live="polite" aria-atomic="true" data-wbg-slider-block-blog-status>
  </div>
  <?php endif; ?>

  <?php if ( $wbg_has_button ) : ?>
  <div class="wbg-slider-block-blog__footer">
    <div class="wp-block-button wbg-slider-block-blog__button">
      <a class="wp-block-button__link wp-element-button"
        <?php echo $wbg_link_attrs; ?>><?php echo wp_kses_post( $wbg_button_text ); ?></a>
    </div>
  </div>
  <?php endif; ?>
</section>
<?php
// phpcs:enable