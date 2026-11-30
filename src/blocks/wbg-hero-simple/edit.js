/**
 * Hero - Simple: editor view.
 *
 * In the editor the subheading is always shown as an h6 and the heading as an h1.
 * The front end (render.php) swaps the tags for SEO when a subheading is present.
 */
import { __ } from "@wordpress/i18n";
import { useEffect } from "@wordpress/element";
import { useSelect, useDispatch } from "@wordpress/data";
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	RichText,
	store as blockEditorStore,
} from "@wordpress/block-editor";
import {
	PanelBody,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
} from "@wordpress/components";

const ALLOWED_BLOCKS = ["core/paragraph", "core/heading", "core/buttons"];
const HEADING_LEVELS = [3, 4, 5, 6];
const TEMPLATE = [
	["core/paragraph", { placeholder: __("Text…", "wbg-blocks") }],
	["core/buttons", { layout: { type: "flex", justifyContent: "center" } }],
];

export default function Edit({ attributes, setAttributes, clientId }) {
	const { subheading, heading, contentWidth } = attributes;

	const blockProps = useBlockProps({
		className: [
			"wbg-hero-simple",
			"alignfull",
			contentWidth === "wide" ? "content-width--wide" : "",
		]
			.filter(Boolean)
			.join(" "),
	});

	const innerBlocksProps = useInnerBlocksProps(
		{ className: "wbg-hero-simple__inner-blocks" },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
		},
	);

	// Keep child headings to h3–h6: limit the level dropdown, and bump any
	// h1/h2 (a new heading defaults to h2) up to h3.
	const innerBlocks = useSelect(
		(select) => select(blockEditorStore).getBlocks(clientId),
		[clientId],
	);
	const { updateBlockAttributes, __unstableMarkNextChangeAsNotPersistent } =
		useDispatch(blockEditorStore);

	useEffect(() => {
		innerBlocks.forEach((block) => {
			if (block.name !== "core/heading") {
				return;
			}

			const { level, levelOptions } = block.attributes;
			const levelIsAllowed = HEADING_LEVELS.includes(level);
			const optionsAreSet =
				Array.isArray(levelOptions) &&
				levelOptions.join() === HEADING_LEVELS.join();

			if (levelIsAllowed && optionsAreSet) {
				return;
			}

			__unstableMarkNextChangeAsNotPersistent();
			updateBlockAttributes(block.clientId, {
				level: levelIsAllowed ? level : HEADING_LEVELS[0],
				levelOptions: HEADING_LEVELS,
			});
		});
	}, [innerBlocks]);

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Settings", "wbg-blocks")}>
					<ToggleGroupControl
						label={__("Content Width", "wbg-blocks")}
						value={contentWidth}
						onChange={(value) => setAttributes({ contentWidth: value })}
						isBlock
						__nextHasNoMarginBottom
						__next40pxDefaultSize
					>
						<ToggleGroupControlOption
							value="standard"
							label={__("Standard", "wbg-blocks")}
						/>
						<ToggleGroupControlOption
							value="wide"
							label={__("Wide", "wbg-blocks")}
						/>
					</ToggleGroupControl>
				</PanelBody>
			</InspectorControls>

			<div {...blockProps}>
				<div className="wbg-hero-simple__wrapper">
					<div className="wbg-hero-simple__content">
						<RichText
							tagName="h6"
							className="wp-block-heading wbg-hero-simple__subheading"
							value={subheading}
							onChange={(value) => setAttributes({ subheading: value })}
							placeholder={__("Subheading…", "wbg-blocks")}
							disableLineBreaks
						/>
						<div className="wbg-hero-simple__heading-container">
							<RichText
								tagName="h1"
								className="wp-block-heading wbg-hero-simple__heading"
								value={heading}
								onChange={(value) => setAttributes({ heading: value })}
								placeholder={__("Heading…", "wbg-blocks")}
								disableLineBreaks
							/>
						</div>
					</div>

					<div {...innerBlocksProps} />
				</div>
			</div>
		</>
	);
}
