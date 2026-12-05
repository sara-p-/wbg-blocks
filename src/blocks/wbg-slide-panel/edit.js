/**
 * Slide - Panel: editor view.
 *
 * Layout (flex column):
 *   1. Circle row  – a line, the circle (heading + subheading), a line
 *   2. Content     – any number of paragraph inner blocks
 *
 * The width comes from the parent Slider - Panel block. There are no native
 * settings. In the editor the content is always visible so it can be edited.
 * The circle turns yellow on the selected slide, or on the 2nd slide when no
 * slide is selected, to match the front end's starting state.
 */
import { __ } from "@wordpress/i18n";
import {
	useBlockProps,
	useInnerBlocksProps,
	RichText,
	store as blockEditorStore,
} from "@wordpress/block-editor";
import { useSelect } from "@wordpress/data";

const ALLOWED_BLOCKS = ["core/paragraph"];
const TEMPLATE = [
	["core/paragraph", { placeholder: __("Add details…", "wbg-blocks") }],
];
const HEADING_FORMATS = ["core/bold", "core/italic"];

// The slide that's active before anyone interacts with the block (0-based).
const DEFAULT_ACTIVE_INDEX = 1;

export default function Edit({ attributes, setAttributes, clientId }) {
	const { heading, subheading } = attributes;

	// Find which sibling slide (if any) holds the current selection.
	const { index, activeSibling } = useSelect(
		(select) => {
			const store = select(blockEditorStore);
			const parentId = store.getBlockRootClientId(clientId);
			const siblings = store.getBlockOrder(parentId);
			const selectedId = store.getSelectedBlockClientId();

			let active;
			if (selectedId) {
				const selectedParents = store.getBlockParents(selectedId);
				active = siblings.find(
					(id) => id === selectedId || selectedParents.includes(id),
				);
			}

			return {
				index: store.getBlockIndex(clientId),
				activeSibling: active,
			};
		},
		[clientId],
	);

	const isActive = activeSibling
		? activeSibling === clientId
		: index === DEFAULT_ACTIVE_INDEX;

	const blockProps = useBlockProps({
		className: ["wbg-slide-panel", "is-editor", isActive ? "is-active" : ""]
			.filter(Boolean)
			.join(" "),
	});

	// templateLock false: the slider locks its own slides with "all", and
	// without this the lock would carry down and stop paragraphs being added.
	const innerBlocksProps = useInnerBlocksProps(
		{ className: "wbg-slide-panel__content-inner" },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			templateLock: false,
		},
	);

	return (
		<div {...blockProps}>
			<div className="wbg-slide-panel__circle-row">
				<span
					className="wbg-slide-panel__line wbg-slide-panel__line--start"
					aria-hidden="true"
				/>
				<div className="wbg-slide-panel__circle">
					<RichText
						tagName="h3"
						className="wbg-slide-panel__heading"
						value={heading}
						onChange={(value) => setAttributes({ heading: value })}
						placeholder={__("Heading", "wbg-blocks")}
						allowedFormats={HEADING_FORMATS}
					/>
					<RichText
						tagName="p"
						className="wbg-slide-panel__subheading"
						value={subheading}
						onChange={(value) => setAttributes({ subheading: value })}
						placeholder={__("Subheading", "wbg-blocks")}
						allowedFormats={HEADING_FORMATS}
					/>
				</div>
				<span
					className="wbg-slide-panel__line wbg-slide-panel__line--end"
					aria-hidden="true"
				/>
			</div>

			<div className="wbg-slide-panel__content">
				<div {...innerBlocksProps} />
			</div>
		</div>
	);
}
