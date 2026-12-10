<?php
/**
 * Blog filters: URL parameters, main-query filtering and shared helpers.
 *
 * Used by the wbg-blog-filters and wbg-blog-posts blocks. Require this file
 * from the main wbg-blocks plugin file.
 *
 * URL parameters
 * They're prefixed so WP doesn't read the request as a category, tag, author
 * or date archive and switch templates. The visitor stays on the page they
 * filtered from, with the filters still showing.
 * - blog_cat:    category slug
 * - blog_tag:    tag slug
 * - blog_author: author slug (the user_nicename in their author URL)
 * - blog_date:   YYYY or YYYY-MM
 *
 * Where they apply
 * - The main query on the blog page (posts page) and on post archives:
 *   category, tag, author and date.
 * - On an archive, the filter that matches the archive is ignored (a
 *   category archive is already one category). The filters block hides it.
 * - Search requests are never touched, so the site-wide search and
 *   Relevanssi aren't affected.
 *
 * @package wbg-blocks
 */

defined( 'ABSPATH' ) || exit;

/*
 * Settings.
 * ------------------------------------------------------------------------ */

/**
 * The URL parameter for each filter.
 *
 * @return array<string, string>
 */
function wbg_blog_filters_params() {
	return array(
		'category' => 'blog_cat',
		'tag'      => 'blog_tag',
		'author'   => 'blog_author',
		'date'     => 'blog_date',
	);
}

/*
 * Query vars.
 * ------------------------------------------------------------------------ */

add_filter(
	'query_vars',
	function ( $vars ) {
		return array_merge( $vars, array_values( wbg_blog_filters_params() ) );
	}
);

/*
 * Views.
 * ------------------------------------------------------------------------ */

/**
 * Whether the filters work on this request: the blog page or a post archive.
 *
 * @param WP_Query|null $query Query to check. Defaults to the main query.
 * @return bool
 */
function wbg_blog_filters_is_supported_view( $query = null ) {
	$query = $query ? $query : $GLOBALS['wp_query'];

	if ( ! $query instanceof WP_Query || $query->is_search() || $query->is_feed() ) {
		return false;
	}

	return $query->is_home()
		|| $query->is_category()
		|| $query->is_tag()
		|| $query->is_author()
		|| $query->is_date();
}

/**
 * The filters that make sense on this request. The one matching the current
 * archive is left out.
 *
 * @param WP_Query|null $query Query to check. Defaults to the main query.
 * @return string[] Filter keys: category, tag, author, date.
 */
function wbg_blog_filters_available( $query = null ) {
	$query = $query ? $query : $GLOBALS['wp_query'];

	if ( ! wbg_blog_filters_is_supported_view( $query ) ) {
		return array();
	}

	$available = array(
		'category' => ! $query->is_category(),
		'tag'      => ! $query->is_tag(),
		'author'   => ! $query->is_author(),
		'date'     => ! $query->is_date(),
	);

	return array_keys( array_filter( $available ) );
}

/*
 * Values.
 * ------------------------------------------------------------------------ */

/**
 * The cleaned value of each filter from the URL ('' when not set).
 *
 * @param WP_Query|null $query Query to read. Defaults to the main query.
 * @return array<string, string>
 */
function wbg_blog_filters_values( $query = null ) {
	$query  = $query ? $query : $GLOBALS['wp_query'];
	$values = array();

	foreach ( wbg_blog_filters_params() as $key => $param ) {
		$raw = $query instanceof WP_Query ? $query->get( $param ) : '';
		$raw = is_string( $raw ) ? trim( $raw ) : '';

		if ( 'date' === $key ) {
			$values[ $key ] = preg_match( '/^\d{4}(-\d{2})?$/', $raw ) ? $raw : '';
		} else {
			$values[ $key ] = sanitize_title( $raw );
		}
	}

	return $values;
}

/**
 * The filters in use on this request: set in the URL and available here.
 *
 * @param WP_Query|null $query Query to read. Defaults to the main query.
 * @return array<string, string>
 */
function wbg_blog_filters_active( $query = null ) {
	$available = wbg_blog_filters_available( $query );
	$values    = array_filter( wbg_blog_filters_values( $query ) );

	return array_intersect_key( $values, array_flip( $available ) );
}

/*
 * Main query.
 * ------------------------------------------------------------------------ */

/**
 * Applies the active filters to the main query.
 *
 * @param WP_Query $query The query being set up.
 */
function wbg_blog_filters_apply( $query ) {
	if ( is_admin() || ! $query->is_main_query() ) {
		return;
	}

	$active = wbg_blog_filters_active( $query );
	if ( empty( $active ) ) {
		return;
	}

	// Category and tag: added to any tax query the archive already has.
	$tax_query = $query->get( 'tax_query' );
	$tax_query = is_array( $tax_query ) ? $tax_query : array();

	if ( ! empty( $active['category'] ) ) {
		$tax_query[] = array(
			'taxonomy'         => 'category',
			'field'            => 'slug',
			'terms'            => array( $active['category'] ),
			'include_children' => true,
		);
	}

	if ( ! empty( $active['tag'] ) ) {
		$tax_query[] = array(
			'taxonomy' => 'post_tag',
			'field'    => 'slug',
			'terms'    => array( $active['tag'] ),
		);
	}

	if ( ! empty( $tax_query ) ) {
		if ( ! isset( $tax_query['relation'] ) ) {
			$tax_query['relation'] = 'AND';
		}
		$query->set( 'tax_query', $tax_query );
	}

	// Author: an unknown author slug matches nothing.
	if ( ! empty( $active['author'] ) ) {
		$user = get_user_by( 'slug', $active['author'] );
		if ( $user ) {
			$query->set( 'author', (int) $user->ID );
		} else {
			$query->set( 'post__in', array( 0 ) );
		}
	}

	// Date: a year, or a year and month.
	if ( ! empty( $active['date'] ) ) {
		$parts = array_map( 'intval', explode( '-', $active['date'] ) );
		$date  = array( 'year' => $parts[0] );
		if ( ! empty( $parts[1] ) ) {
			$date['month'] = $parts[1];
		}
		$query->set( 'date_query', array( $date ) );
	}
}
add_action( 'pre_get_posts', 'wbg_blog_filters_apply' );

/**
 * Keeps a filtered page with no matches from turning into a 404, so the
 * filters stay on screen with a "no posts match" message instead. Date
 * archives would otherwise 404 when nothing matches.
 *
 * @param bool     $preempt  Whether to skip WP's 404 handling.
 * @param WP_Query $wp_query The main query.
 * @return bool
 */
function wbg_blog_filters_prevent_404( $preempt, $wp_query ) {
	if ( $preempt || $wp_query->is_paged() || empty( wbg_blog_filters_active( $wp_query ) ) ) {
		return $preempt;
	}

	status_header( 200 );
	return true;
}
add_filter( 'pre_handle_404', 'wbg_blog_filters_prevent_404', 10, 2 );

/*
 * Options for the filters block.
 * ------------------------------------------------------------------------ */

/**
 * The choices for one filter, as value => label.
 *
 * @param string $key         Filter key: category, tag, author or date.
 * @param string $granularity For the date filter: 'year' or 'month'.
 * @return array<string, string>
 */
function wbg_blog_filters_options( $key, $granularity = 'month' ) {
	switch ( $key ) {
		case 'category':
			return wbg_blog_filters_category_options();

		case 'tag':
			$terms = get_terms(
				array(
					'taxonomy'   => 'post_tag',
					'hide_empty' => true,
					'orderby'    => 'name',
				)
			);
			$options = array();
			if ( ! is_wp_error( $terms ) ) {
				foreach ( $terms as $term ) {
					$options[ $term->slug ] = $term->name;
				}
			}
			return $options;

		case 'author':
			$users = get_users(
				array(
					'has_published_posts' => array( 'post' ),
					'orderby'             => 'display_name',
					'fields'              => array( 'display_name', 'user_nicename' ),
				)
			);
			$options = array();
			foreach ( $users as $user ) {
				$options[ $user->user_nicename ] = $user->display_name;
			}
			return $options;

		case 'date':
			return wbg_blog_filters_date_options( $granularity );
	}

	return array();
}

/**
 * Categories with posts, in hierarchy order, children indented with dashes.
 *
 * @return array<string, string>
 */
function wbg_blog_filters_category_options() {
	$terms = get_terms(
		array(
			'taxonomy'   => 'category',
			'hide_empty' => true,
			'orderby'    => 'name',
		)
	);

	if ( is_wp_error( $terms ) || empty( $terms ) ) {
		return array();
	}

	// Group by parent. A child whose parent has no posts (so isn't listed)
	// goes to the top level.
	$ids      = wp_list_pluck( $terms, 'term_id' );
	$children = array();
	foreach ( $terms as $term ) {
		$parent                = in_array( $term->parent, $ids, true ) ? $term->parent : 0;
		$children[ $parent ][] = $term;
	}

	$options = array();
	$walk    = function ( $parent, $depth ) use ( &$walk, &$options, $children ) {
		if ( empty( $children[ $parent ] ) ) {
			return;
		}
		foreach ( $children[ $parent ] as $term ) {
			$options[ $term->slug ] = str_repeat( '— ', $depth ) . $term->name;
			$walk( $term->term_id, $depth + 1 );
		}
	};
	$walk( 0, 0 );

	return $options;
}

/**
 * Years or months that have published posts, newest first.
 *
 * @param string $granularity 'year' or 'month'.
 * @return array<string, string>
 */
function wbg_blog_filters_date_options( $granularity = 'month' ) {
	global $wpdb;

	$by_month  = 'year' !== $granularity;
	$cache_key = 'wbg_blog_dates_' . ( $by_month ? 'month' : 'year' ) . '_' . wp_cache_get_last_changed( 'posts' );
	$rows      = wp_cache_get( $cache_key, 'wbg-blocks' );

	if ( false === $rows ) {
		$select = $by_month ? 'YEAR(post_date) AS y, MONTH(post_date) AS m' : 'YEAR(post_date) AS y, 0 AS m';
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_results( "SELECT DISTINCT {$select} FROM {$wpdb->posts} WHERE post_type = 'post' AND post_status = 'publish' ORDER BY y DESC, m DESC" );
		wp_cache_set( $cache_key, $rows, 'wbg-blocks' );
	}

	$options = array();
	foreach ( (array) $rows as $row ) {
		$year = (int) $row->y;
		if ( $by_month ) {
			$month                                       = (int) $row->m;
			$options[ sprintf( '%04d-%02d', $year, $month ) ] = date_i18n( 'F Y', mktime( 0, 0, 0, $month, 1, $year ) );
		} else {
			$options[ (string) $year ] = (string) $year;
		}
	}

	return $options;
}

/*
 * Form target.
 * ------------------------------------------------------------------------ */

/**
 * Where the filters form submits: the current page without its page number
 * or filter parameters. Any other query parameters (for example ?cat= on
 * plain permalinks) come back as hidden fields, since a GET form replaces
 * the action URL's query string.
 *
 * @return array{action: string, hidden: array<string, string>, clear: string}
 */
function wbg_blog_filters_form_target() {
	$url = remove_query_arg(
		array_merge( array_values( wbg_blog_filters_params() ), array( 'paged' ) ),
		get_pagenum_link( 1, false )
	);

	$hidden = array();
	$query  = wp_parse_url( $url, PHP_URL_QUERY );
	if ( $query ) {
		wp_parse_str( $query, $hidden );
		$hidden = array_filter( $hidden, 'is_scalar' );
	}

	$action = strtok( $url, '?' );

	return array(
		'action' => $action,
		'hidden' => $hidden,
		'clear'  => $hidden ? add_query_arg( $hidden, $action ) : $action,
	);
}