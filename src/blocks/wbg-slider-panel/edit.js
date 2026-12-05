/**
 * Slider - Panel: editor view.
 *
 * Holds exactly three Slide - Panel blocks in a 3-column grid. Padding,
 * background color and background image come from native block supports
 * (see block.json), which useBlockProps() applies to the wrapper
 * automatically.
 *
 * The mobile slider (arrows, one slide at a time) is front end only. On a
 * narrow editor canvas the slides sit in a row you can scroll sideways.
 */
import { useBlockProps, useInnerBlocksProps } from "@wordpress/block-editor";

const ALLOWED_BLOCKS = ["wbg-blocks/wbg-slide-panel"];

const TEMPLATE = [
	["wbg-blocks/wbg-slide-panel"],
	["wbg-blocks/wbg-slide-panel"],
	["wbg-blocks/wbg-slide-panel"],
];

export default function Edit() {
	const blockProps = useBlockProps({
		className: ["wbg-slider-panel", "is-editor"].join(" "),
	});

	// templateLock "all" keeps exactly three slides: they can't be added,
	// removed or moved. Each slide's own fields and paragraphs stay editable.
	const innerBlocksProps = useInnerBlocksProps(
		{ className: "wbg-slider-panel__track" },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			templateLock: "all",
			orientation: "horizontal",
			renderAppender: false,
		},
	);

	return (
		<div {...blockProps}>
			<div className="wbg-slider-panel__viewport">
				<div {...innerBlocksProps} />
			</div>
		</div>
	);
}
