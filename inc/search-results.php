<?php
/**
 * Search results: query setup and shared helpers.
 *
 * Used by the wbg-search-results block. Require this file from the main
 * wbg-blocks plugin file.
 *
 * Two views of the same search, both from WP's main search query (so
 * Relevanssi runs on them as usual):
 *
 * - Overview: /?s=orchid
 *   One search that fetches the top results in one batch (100 by default).
 *   The block shows the best few per post type, with a "See all" link for
 *   each type. No pagination.
 *
 * - Single type: /?s=orchid&wbg_type=event
 *   The same search limited to one post type, as a flat grid with normal
 *   pagination (12 per page by default).
 *
 * The type uses its own parameter, wbg_type, instead of WP's post_type,
 * because WP drops post_type=page from public URLs (pages aren't
 * "publicly queryable"), which would break "See all pages".
 *
 * @package wbg-blocks
 */

defined( 'ABSPATH' ) || exit;

/*
 * Settings.
 * ------------------------------------------------------------------------ */

/**
 * How many results the overview fetches in its one batch. Group counts and
 * "See all" links are based on this batch.
 *
 * @return int
 */
function wbg_search_results_overview_limit() {
	return (int) apply_filters( 'wbg_search_results_overview_limit', 100 );
}

/**
 * Results per page in the single-type view. 12 fills whole rows at 3, 2
 * and 1 columns.
 *
 * @return int
 */
function wbg_search_results_per_page() {
	return (int) apply_filters( 'wbg_search_results_per_page', 12 );
}

/*
 * Query var.
 * ------------------------------------------------------------------------ */

add_filter(
	'query_vars',
	function ( $vars ) {
		$vars[] = 'wbg_type';
		return $vars;
	}
);

/*
 * Helpers.
 * ------------------------------------------------------------------------ */

/**
 * The post type for the single-type view, or '' for the overview. Only
 * post types that appear in search are accepted.
 *
 * @param WP_Query|null $query Query to read. Defaults to the main query.
 * @return string
 */
function wbg_search_results_type( $query = null ) {
	$query = $query ? $query : $GLOBALS['wp_query'];
	$type  = $query instanceof WP_Query ? $query->get( 'wbg_type' ) : '';
	$type  = is_string( $type ) ? sanitize_key( $type ) : '';

	if ( '' === $type ) {
		return '';
	}

	$searchable = get_post_types( array( 'exclude_from_search' => false ) );

	return in_array( $type, $searchable, true ) ? $type : '';
}

/**
 * Link to the single-type view of a search.
 *
 * @param string $search_term The search term.
 * @param string $type        Post type.
 * @return string
 */
function wbg_search_results_type_url( $search_term, $type ) {
	return add_query_arg(
		array(
			's'        => rawurlencode( $search_term ),
			'wbg_type' => $type,
		),
		home_url( '/' )
	);
}

/**
 * Link to the overview of a search (all post types).
 *
 * @param string $search_term The search term.
 * @return string
 */
function wbg_search_results_overview_url( $search_term ) {
	return add_query_arg( 's', rawurlencode( $search_term ), home_url( '/' ) );
}

/*
 * Main query.
 * ------------------------------------------------------------------------ */

/**
 * Sets up the main search query for the overview or the single-type view.
 * Runs before Relevanssi, which reads these settings when it searches.
 *
 * @param WP_Query $query The query being set up.
 */
function wbg_search_results_setup_query( $query ) {
	if ( is_admin() || ! $query->is_main_query() || ! $query->is_search() ) {
		return;
	}

	$type = wbg_search_results_type( $query );

	if ( $type ) {
		// Single type: one post type, normal pagination.
		$query->set( 'post_type', $type );
		$query->set( 'posts_per_page', wbg_search_results_per_page() );
		return;
	}

	// Overview: the top results in one batch, no pagination.
	$query->set( 'posts_per_page', wbg_search_results_overview_limit() );
	$query->set( 'paged', 1 );
}
add_action( 'pre_get_posts', 'wbg_search_results_setup_query' );