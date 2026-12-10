/**
 * Blog Filters: editor view.
 *
 * A full-width bar of post filters for the blog page and post archives.
 * The real options come from render.php, so the editor shows each enabled
 * filter as a disabled dropdown to preview the layout.
 *
 * Settings
 * - Layout width (one attribute, `layoutWidth`):
 *   - Standard (default): __wrapper is the WP wide width.
 *   - Wide: adds .layout--wide, and __wrapper is the theme.json
 *     settings.custom.layout.extra-wide width.
 * - Filters: show or hide category, tag, author and date
 *   (`showCategory`, `showTag`, `showAuthor`, `showDate`).
 * - Date filter by month or by year (`dateGranularity`).
 * - Top/bottom padding, background color, background image and text color
 *   all use WP's native block supports (see block.json), so their controls
 *   sit in the Styles tab and WP adds the classes/styles itself.
 *
 * Alignment is turned off; the block is always .alignfull.
 *
 * Markup
 * - .wbg-blog-filters.alignfull: background, colors, top/bottom padding.
 *   - __wrapper: the filters. Width from the layout setting, with WP root
 *     padding left and right.
 *     - __form: __fields (one __field per filter), then __actions.
 */
import { __ } from "@wordpress/i18n";
import { useBlockProps, InspectorControls } from "@wordpress/block-editor";
import {
	PanelBody,
	ToggleControl,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
} from "@wordpress/components";

const LAYOUT_OPTIONS = [
	{ label: __("Standard", "wbg-blocks"), value: "standard" },
	{ label: __("Wide", "wbg-blocks"), value: "wide" },
];

const DATE_OPTIONS = [
	{ label: __("Month", "wbg-blocks"), value: "month" },
	{ label: __("Year", "wbg-blocks"), value: "year" },
];

const FILTERS = [
	{
		key: "category",
		attribute: "showCategory",
		label: __("Category", "wbg-blocks"),
		all: __("All categories", "wbg-blocks"),
	},
	{
		key: "tag",
		attribute: "showTag",
		label: __("Tag", "wbg-blocks"),
		all: __("All tags", "wbg-blocks"),
	},
	{
		key: "author",
		attribute: "showAuthor",
		label: __("Author", "wbg-blocks"),
		all: __("All authors", "wbg-blocks"),
	},
	{
		key: "date",
		attribute: "showDate",
		label: __("Date", "wbg-blocks"),
		all: __("All dates", "wbg-blocks"),
	},
];

export default function Edit({ attributes, setAttributes }) {
	const { layoutWidth, dateGranularity, showDate } = attributes;
	const isWide = "wide" === layoutWidth;
	const shownFilters = FILTERS.filter((filter) => attributes[filter.attribute]);

	/* ------------------------------------------------------------------ */
	/* Markup                                                             */
	/* ------------------------------------------------------------------ */

	const blockProps = useBlockProps({
		className: `wbg-blog-filters alignfull${isWide ? " layout--wide" : ""}`,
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
								? __("Filters use the extra-wide width.", "wbg-blocks")
								: __("Filters use the theme's wide width.", "wbg-blocks")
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

				<PanelBody title={__("Filters", "wbg-blocks")}>
					{FILTERS.map((filter) => (
						<ToggleControl
							key={filter.key}
							label={filter.label}
							checked={!!attributes[filter.attribute]}
							onChange={(value) => setAttributes({ [filter.attribute]: value })}
							__nextHasNoMarginBottom
						/>
					))}

					{showDate && (
						<ToggleGroupControl
							label={__("Filter dates by", "wbg-blocks")}
							value={dateGranularity}
							onChange={(value) =>
								setAttributes({ dateGranularity: value || "month" })
							}
							isBlock
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						>
							{DATE_OPTIONS.map((option) => (
								<ToggleGroupControlOption
									key={option.value}
									value={option.value}
									label={option.label}
								/>
							))}
						</ToggleGroupControl>
					)}

					<p className="components-base-control__help">
						{__(
							"On an archive, the filter that matches it is hidden (for example, Category on a category archive).",
							"wbg-blocks",
						)}
					</p>
				</PanelBody>
			</InspectorControls>

			<div {...blockProps}>
				<div className="wbg-blog-filters__wrapper">
					{shownFilters.length === 0 ? (
						<p className="wbg-blog-filters__notice">
							{__(
								"Turn on at least one filter in the block settings.",
								"wbg-blocks",
							)}
						</p>
					) : (
						<div className="wbg-blog-filters__form">
							<div className="wbg-blog-filters__fields">
								{shownFilters.map((filter) => (
									<div
										key={filter.key}
										className={`wbg-blog-filters__field wbg-blog-filters__field--${filter.key}`}
									>
										<label className="wbg-blog-filters__label fake--h6">
											{filter.label}
										</label>
										<select className="wbg-blog-filters__select" disabled>
											<option>{filter.all}</option>
										</select>
									</div>
								))}
							</div>

							<div className="wbg-blog-filters__actions">
								<button
									type="button"
									className="wbg-blog-filters__submit wp-element-button"
									disabled
								>
									{__("Filter", "wbg-blocks")}
								</button>
							</div>
						</div>
					)}
				</div>
			</div>
		</>
	);
}
