<?php
/**
 * Blog Filters: front-end render.
 *
 * A full-width bar of post filters for the blog page and post archives
 * (category, tag, author, date). It's a plain GET form that submits back to
 * the current page with prefixed URL parameters (blog_cat, blog_tag,
 * blog_author, blog_date). includes/blog-filters.php applies them to the
 * main query, and the Blog Posts block shows the result. No search term is
 * involved, so the request never becomes a search and Relevanssi isn't used.
 *
 * Renders nothing on search pages, custom post type archives and other
 * views where the filters don't apply. On an archive, the filter matching
 * the archive is hidden (no Category filter on a category archive).
 * A filter with no choices (for example, no tags in use) is hidden too.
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
 * - .wbg-blog-filters.alignfull: background, colors, top/bottom padding.
 *   - __wrapper: the filters. Width from the layout setting, with WP root
 *     padding left and right.
 *     - __form
 *       - __fields: one __field per filter (__label + __select).
 *       - __actions: __submit, and __clear when filters are in use.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (unused).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

/*
 * Only render where the filters apply.
 * ------------------------------------------------------------------------ */

if ( ! function_exists( 'wbg_blog_filters_is_supported_view' ) || ! wbg_blog_filters_is_supported_view() ) {
	return;
}

/*
 * Attributes.
 * ------------------------------------------------------------------------ */

$wbg_is_wide     = isset( $attributes['layoutWidth'] ) && 'wide' === $attributes['layoutWidth'];
$wbg_granularity = isset( $attributes['dateGranularity'] ) && 'year' === $attributes['dateGranularity'] ? 'year' : 'month';

$wbg_shown = array(
	'category' => ! isset( $attributes['showCategory'] ) || $attributes['showCategory'],
	'tag'      => ! isset( $attributes['showTag'] ) || $attributes['showTag'],
	'author'   => ! isset( $attributes['showAuthor'] ) || $attributes['showAuthor'],
	'date'     => ! isset( $attributes['showDate'] ) || $attributes['showDate'],
);

/*
 * Filters.
 * ------------------------------------------------------------------------ */

$wbg_labels = array(
	'category' => array( __( 'Category', 'wbg-blocks' ), __( 'All categories', 'wbg-blocks' ) ),
	'tag'      => array( __( 'Tag', 'wbg-blocks' ), __( 'All tags', 'wbg-blocks' ) ),
	'author'   => array( __( 'Author', 'wbg-blocks' ), __( 'All authors', 'wbg-blocks' ) ),
	'date'     => array( __( 'Date', 'wbg-blocks' ), __( 'All dates', 'wbg-blocks' ) ),
);

$wbg_params = wbg_blog_filters_params();
$wbg_values = wbg_blog_filters_values();

// Shown in the settings, available on this page, and with choices to pick.
$wbg_fields = array();
foreach ( wbg_blog_filters_available() as $wbg_key ) {
	if ( empty( $wbg_shown[ $wbg_key ] ) ) {
		continue;
	}
	$wbg_options = wbg_blog_filters_options( $wbg_key, $wbg_granularity );
	if ( ! empty( $wbg_options ) ) {
		$wbg_fields[ $wbg_key ] = $wbg_options;
	}
}

if ( empty( $wbg_fields ) ) {
	return;
}

$wbg_has_filters = ! empty( wbg_blog_filters_active() );
$wbg_target      = wbg_blog_filters_form_target();
$wbg_id          = wp_unique_id( 'wbg-blog-filters-' );

/*
 * Output.
 * ------------------------------------------------------------------------ */

$wbg_classes = array( 'wbg-blog-filters', 'alignfull' );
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
  <div class="wbg-blog-filters__wrapper">

    <form class="wbg-blog-filters__form" method="get" action="<?php echo esc_url( $wbg_target['action'] ); ?>"
      aria-label="<?php esc_attr_e( 'Filter posts', 'wbg-blocks' ); ?>">

      <?php foreach ( $wbg_target['hidden'] as $wbg_name => $wbg_value ) : ?>
      <input type="hidden" name="<?php echo esc_attr( $wbg_name ); ?>" value="<?php echo esc_attr( $wbg_value ); ?>">
      <?php endforeach; ?>

      <div class="wbg-blog-filters__fields">
        <?php
        foreach ( $wbg_fields as $wbg_key => $wbg_options ) :
          $wbg_field_id = $wbg_id . '-' . $wbg_key;
          $wbg_current  = $wbg_values[ $wbg_key ];
          ?>
        <div class="wbg-blog-filters__field wbg-blog-filters__field--<?php echo esc_attr( $wbg_key ); ?>">
          <label class="wbg-blog-filters__label fake--h6"
            for="<?php echo esc_attr( $wbg_field_id ); ?>"><?php echo esc_html( $wbg_labels[ $wbg_key ][0] ); ?></label>
          <select class="wbg-blog-filters__select" id="<?php echo esc_attr( $wbg_field_id ); ?>"
            name="<?php echo esc_attr( $wbg_params[ $wbg_key ] ); ?>">
            <option value=""><?php echo esc_html( $wbg_labels[ $wbg_key ][1] ); ?></option>
            <?php foreach ( $wbg_options as $wbg_value => $wbg_label ) : ?>
            <option value="<?php echo esc_attr( $wbg_value ); ?>"
              <?php selected( (string) $wbg_value, $wbg_current ); ?>><?php echo esc_html( $wbg_label ); ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <?php endforeach; ?>
      </div>

      <div class="wbg-blog-filters__actions">
        <button type="submit"
          class="wbg-blog-filters__submit wp-element-button"><?php esc_html_e( 'Filter', 'wbg-blocks' ); ?></button>
        <?php if ( $wbg_has_filters ) : ?>
        <a class="wbg-blog-filters__clear"
          href="<?php echo esc_url( $wbg_target['clear'] ); ?>"><?php esc_html_e( 'Clear filters', 'wbg-blocks' ); ?></a>
        <?php endif; ?>
      </div>

    </form>

  </div>
</div>