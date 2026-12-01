<?php
/**
 * Content Divider: front-end render.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (unused).
 * @var WP_Block $block      Block instance.
 *
 * @package wbg-blocks
 */

$wbg_wrapper_classes = array( 'wbg-layout-divider', 'alignfull' );

// Adds the background color class/inline style from the native color support.
$wbg_wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class'       => implode( ' ', $wbg_wrapper_classes ),
		'aria-hidden' => 'true',
	)
);
?>
<div <?php echo $wbg_wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>></div>