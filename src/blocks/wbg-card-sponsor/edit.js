/**
 * Card - Sponsor: editor view.
 *
 * Layout (all centered, 48 gap between each):
 *   1. Optional heading  – RichText, rendered as p.fake--h6
 *   2. Image             – a single, locked core/image inner block
 *   3. Optional text     – RichText, rendered as a p (288px wide)
 *
 * Padding, text color and background color come from native block supports
 * (see block.json), which useBlockProps() applies to the wrapper automatically.
 */
import { __ } from "@wordpress/i18n";
import {
	useBlockProps,
	useInnerBlocksProps,
	RichText,
	store as blockEditorStore,
} from "@wordpress/block-editor";
import { useSelect } from "@wordpress/data";

const ALLOWED_BLOCKS = ["core/image"];
const TEMPLATE = [["core/image"]];

export default function Edit({
	attributes,
	setAttributes,
	isSelected,
	clientId,
}) {
	const { heading, text } = attributes;

	// Show the optional fields when they have content, or while the card
	// (or the image inside it) is selected so they can be filled in.
	const hasSelectedInnerBlock = useSelect(
		(select) => select(blockEditorStore).hasSelectedInnerBlock(clientId, true),
		[clientId],
	);
	const isActive = isSelected || hasSelectedInnerBlock;
	const showHeading = !!heading || isActive;
	const showText = !!text || isActive;

	const blockProps = useBlockProps({
		className: "wbg-card-sponsor",
	});

	// The image renders directly inside the block wrapper so the gap applies
	// between it and the heading/text. templateLock "all" keeps exactly one
	// image: it can't be removed or moved, and no other blocks can be added.
	const { children, ...innerBlocksProps } = useInnerBlocksProps(blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
		templateLock: "all",
	});

	return (
		<div {...innerBlocksProps}>
			{showHeading && (
				<RichText
					tagName="p"
					className="wbg-card-sponsor__heading fake--h6"
					value={heading}
					onChange={(value) => setAttributes({ heading: value })}
					placeholder={__("Optional heading…", "wbg-blocks")}
					allowedFormats={["core/bold", "core/italic"]}
				/>
			)}
			{children}
			{showText && (
				<RichText
					tagName="p"
					className="wbg-card-sponsor__text"
					value={text}
					onChange={(value) => setAttributes({ text: value })}
					placeholder={__("Optional text…", "wbg-blocks")}
					allowedFormats={["core/bold", "core/italic", "core/link"]}
				/>
			)}
		</div>
	);
}
