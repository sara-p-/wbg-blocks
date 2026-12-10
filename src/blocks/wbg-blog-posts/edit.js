/**
 * Blog Posts: editor view.
 *
 * A full-width grid of the posts on the blog page or an archive. The posts
 * are rendered by render.php from the main query, so there are no real
 * posts in the editor. Placeholder cards show the grid instead.
 *
 * Settings
 * - Layout width (one attribute, `layoutWidth`):
 *   - Standard (default): __wrapper is the WP wide width.
 *   - Wide: adds .layout--wide, and __wrapper is the theme.json
 *     settings.custom.layout.extra-wide width.
 * - Top/bottom padding, background color, background image and text color
 *   all use WP's native block supports (see block.json), so their controls
 *   sit in the Styles tab and WP adds the classes/styles itself.
 *
 * Alignment is turned off; the block is always .alignfull.
 *
 * Markup
 * - .wbg-blog-posts.alignfull: background, colors, top/bottom padding.
 *   - __wrapper: the posts. Width from the layout setting, with WP root
 *     padding left and right.
 *     - __summary, then the __list grid of __item cards.
 */
import { __ } from "@wordpress/i18n";
import { useBlockProps, InspectorControls } from "@wordpress/block-editor";
import {
	PanelBody,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
} from "@wordpress/components";

const LAYOUT_OPTIONS = [
	{ label: __("Standard", "wbg-blocks"), value: "standard" },
	{ label: __("Wide", "wbg-blocks"), value: "wide" },
];

const PLACEHOLDER_COUNT = 6; // Two full rows at 3 columns.

export default function Edit({ attributes, setAttributes }) {
	const { layoutWidth } = attributes;
	const isWide = "wide" === layoutWidth;

	/* ------------------------------------------------------------------ */
	/* Markup                                                             */
	/* ------------------------------------------------------------------ */

	const blockProps = useBlockProps({
		className: `wbg-blog-posts alignfull${isWide ? " layout--wide" : ""}`,
	});

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Layout", "wbg-blocks")}>
					<ToggleGroupControl
						label={__("Layout width", "wbg-blocks")}
						value={layoutWidth}
						onChange={(value) =>
							setAttributes({ layoutWidth: value || "standard" })
						}
						help={
							isWide
								? __("Posts use the extra-wide width.", "wbg-blocks")
								: __("Posts use the theme's wide width.", "wbg-blocks")
						}
						isBlock
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					>
						{LAYOUT_OPTIONS.map((option) => (
							<ToggleGroupControlOption
								key={option.value}
								value={option.value}
								label={option.label}
							/>
						))}
					</ToggleGroupControl>
				</PanelBody>
			</InspectorControls>

			<div {...blockProps}>
				<div className="wbg-blog-posts__wrapper">
					<p className="wbg-blog-posts__summary fake--h6">
						{__(
							"Posts show here on the blog page and post archives.",
							"wbg-blocks",
						)}
					</p>

					<ul className="wbg-blog-posts__list" aria-hidden="true">
						{Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => (
							<li key={index} className="wbg-blog-posts__item is-placeholder">
								<div className="wbg-blog-posts__thumb" />
								<div className="wbg-blog-posts__body">
									<p className="wbg-blog-posts__meta">
										{__("Date · Category", "wbg-blocks")}
									</p>
									<h3 className="wbg-blog-posts__title">
										{__("Post title", "wbg-blocks")}
									</h3>
									<p className="wbg-blog-posts__excerpt">
										{__("A short excerpt from the post.", "wbg-blocks")}
									</p>
								</div>
							</li>
						))}
					</ul>
				</div>
			</div>
		</>
	);
}
