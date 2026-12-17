/**
 * Content Banner: editor view.
 *
 * The canvas shows one static copy of the heading and buttons, in a row
 * centred across the full width. The repeating, scrolling version only runs
 * on the front end (view.js). If the row is wider than the canvas, it
 * scrolls sideways.
 *
 * The buttons are an inner core/buttons block, so editors add, remove,
 * link and style them with WordPress's own Button controls.
 */
import { __ } from "@wordpress/i18n";
import { useSelect } from "@wordpress/data";
import {
	useBlockProps,
	useInnerBlocksProps,
	RichText,
	InspectorControls,
	InnerBlocks,
	store as blockEditorStore,
} from "@wordpress/block-editor";
import { PanelBody, RangeControl } from "@wordpress/components";

const HEADING_FORMATS = ["core/bold", "core/italic"];

// Only a Buttons block can go inside. It starts with one empty button.
const ALLOWED_BLOCKS = ["core/buttons"];
const TEMPLATE = [["core/buttons", {}, [["core/button"]]]];

// Scroll speed, in pixels per second. Keep in step with render.php.
const SPEED_DEFAULT = 40;
const SPEED_MIN = 10;
const SPEED_MAX = 150;

export default function Edit({ attributes, setAttributes, clientId }) {
	const { heading, speed } = attributes;

	// One Buttons block holds any number of buttons, so the "+" appender
	// only shows if the Buttons block has been removed.
	const hasInnerBlocks = useSelect(
		(select) => select(blockEditorStore).getBlockOrder(clientId).length > 0,
		[clientId],
	);

	const blockProps = useBlockProps({
		className: "wbg-content-banner alignfull",
	});

	const innerBlocksProps = useInnerBlocksProps(
		{ className: "wbg-content-banner__buttons" },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			templateLock: false,
			renderAppender: hasInnerBlocks ? false : InnerBlocks.ButtonBlockAppender,
		},
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Scrolling", "wbg-blocks")}>
					<RangeControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={__("Scroll speed (pixels per second)", "wbg-blocks")}
						help={__(
							"The banner only scrolls on the live site, on screens wider than 781px. It doesn't scroll in the editor.",
							"wbg-blocks",
						)}
						value={speed ?? SPEED_DEFAULT}
						onChange={(value) =>
							setAttributes({ speed: value ?? SPEED_DEFAULT })
						}
						min={SPEED_MIN}
						max={SPEED_MAX}
						step={5}
						allowReset
						resetFallbackValue={SPEED_DEFAULT}
					/>
				</PanelBody>
			</InspectorControls>

			<div {...blockProps}>
				<div className="wbg-content-banner__viewport">
					<div className="wbg-content-banner__group">
						<RichText
							identifier="heading"
							tagName="h2"
							className="wp-block-heading wbg-content-banner__heading"
							value={heading}
							onChange={(value) => setAttributes({ heading: value })}
							placeholder={__("Heading…", "wbg-blocks")}
							allowedFormats={HEADING_FORMATS}
							disableLineBreaks
						/>

						<div {...innerBlocksProps} />
					</div>
				</div>
			</div>
		</>
	);
}
