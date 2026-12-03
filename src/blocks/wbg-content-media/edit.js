/**
 * Content - Media: editor view.
 *
 * A full-width section that holds one image, video, shortcode or custom HTML
 * block.
 *
 * Settings
 * - Content width (one attribute, `contentWidth`):
 *   - Standard (default): __wrapper is the WP wide width.
 *   - Wide: adds .content--wide, and __wrapper is the theme.json
 *     settings.custom.layout.extra-wide width.
 * - Top/bottom padding, background color and background image all use WP's
 *   native block supports (see block.json), so their controls sit in the
 *   Styles tab and WP adds the classes/styles itself.
 *
 * Alignment is turned off; the block is always .alignfull.
 *
 * Inner block (one only)
 * - Empty: WP's native "+" appender, centred. Clicking it opens the native
 *   quick inserter with the four allowed blocks.
 * - Filled: the appender is hidden and no other block can be added (insert
 *   before/after, duplicate and paste are blocked too). An "×" button in
 *   the top-right corner removes the block and brings the "+" back.
 *
 * Markup
 * - .wbg-content-media.alignfull: background, top/bottom padding.
 *   - __wrapper: width from the content width setting, with WP root padding
 *     left and right.
 *     - __inner (editor only): the inner block, plus the __remove button.
 */
import { __ } from "@wordpress/i18n";
import { useSelect, useDispatch } from "@wordpress/data";
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	InnerBlocks,
	store as blockEditorStore,
} from "@wordpress/block-editor";
import {
	Button,
	PanelBody,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
} from "@wordpress/components";

const ALLOWED_BLOCKS = [
	"core/image",
	"core/video",
	"core/shortcode",
	"core/html",
];

// WP's "close" icon as inline SVG. Dashicons (icon="no-alt") don't load
// inside the editor iframe, so an icon font would show an empty button.
const CLOSE_ICON = (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 24 24"
		width="24"
		height="24"
		aria-hidden="true"
		focusable="false"
	>
		<path d="m13.06 12 6.47-6.47-1.06-1.06L12 10.94 5.53 4.47 4.47 5.53 10.94 12l-6.47 6.47 1.06 1.06L12 13.06l6.47 6.47 1.06-1.06L13.06 12Z" />
	</svg>
);

const WIDTH_OPTIONS = [
	{ label: __("Standard", "wbg-blocks"), value: "standard" },
	{ label: __("Wide", "wbg-blocks"), value: "wide" },
];

export default function Edit({ attributes, setAttributes, clientId }) {
	const { contentWidth } = attributes;
	const isWide = "wide" === contentWidth;

	/* ------------------------------------------------------------------ */
	/* Inner block                                                        */
	/* ------------------------------------------------------------------ */

	// Client ID of the (only) inner block, or undefined when empty.
	const childClientId = useSelect(
		(select) => select(blockEditorStore).getBlockOrder(clientId)[0],
		[clientId],
	);
	const hasChild = !!childClientId;

	const { removeBlock, selectBlock } = useDispatch(blockEditorStore);

	const removeChild = () => {
		removeBlock(childClientId, false);
		// Keep this block selected so the "+" shows straight away.
		selectBlock(clientId);
	};

	/* ------------------------------------------------------------------ */
	/* Markup                                                             */
	/* ------------------------------------------------------------------ */

	const blockProps = useBlockProps({
		className: `wbg-content-media alignfull${isWide ? " content--wide" : ""}`,
	});

	const innerBlocksProps = useInnerBlocksProps(
		{
			className: `wbg-content-media__inner${hasChild ? "" : " is-empty"}`,
		},
		{
			// An empty list once there's a block, so nothing else can be added.
			allowedBlocks: hasChild ? [] : ALLOWED_BLOCKS,
			templateLock: false,
			renderAppender: hasChild ? false : InnerBlocks.ButtonBlockAppender,
		},
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Layout", "wbg-blocks")}>
					<ToggleGroupControl
						label={__("Content width", "wbg-blocks")}
						value={contentWidth}
						onChange={(value) =>
							setAttributes({ contentWidth: value || "standard" })
						}
						help={
							isWide
								? __("Media uses the extra-wide width.", "wbg-blocks")
								: __("Media uses the theme's wide width.", "wbg-blocks")
						}
						isBlock
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					>
						{WIDTH_OPTIONS.map((option) => (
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
				<div className="wbg-content-media__wrapper">
					<div className="wbg-content-media__editor">
						<div {...innerBlocksProps} />

						{hasChild && (
							<Button
								className="wbg-content-media__remove"
								icon={CLOSE_ICON}
								label={__("Remove media", "wbg-blocks")}
								showTooltip
								size="small"
								onClick={removeChild}
							/>
						)}
					</div>
				</div>
			</div>
		</>
	);
}
