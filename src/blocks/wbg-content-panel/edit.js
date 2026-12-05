/**
 * Content - Panel: editor view.
 *
 * Layout:
 *   div.wbg-content-panel (alignfull)
 *     div.__wrapper       – wide width, root padding on the sides
 *       div.__content     – max 518px:
 *         1. Subheading  – RichText, h6
 *         2. Heading     – RichText, h2
 *         3. Text        – RichText, p
 *         4. Image       – WP media picker
 *         5. Buttons     – two RichText buttons with WP link popovers;
 *                          button 2 uses the Outline style
 *     div.__placeholder   – absolutely positioned right half; holds the one
 *                           Slider - Panel inner block
 *
 * Padding, background color and text color come from native block supports
 * (see block.json), which useBlockProps() applies to the wrapper
 * automatically.
 */
import { __, sprintf } from "@wordpress/i18n";
import { useEffect, useMemo, useState } from "@wordpress/element";
import {
	useBlockProps,
	useInnerBlocksProps,
	BlockControls,
	InspectorControls,
	MediaPlaceholder,
	MediaReplaceFlow,
	RichText,
	__experimentalLinkControl as LinkControl,
} from "@wordpress/block-editor";
import {
	PanelBody,
	Popover,
	TextareaControl,
	ToolbarButton,
} from "@wordpress/components";

const ALLOWED_BLOCKS = ["wbg-blocks/wbg-slider-panel"];
const TEMPLATE = [["wbg-blocks/wbg-slider-panel"]];

const HEADING_FORMATS = ["core/bold", "core/italic"];
const TEXT_FORMATS = ["core/bold", "core/italic", "core/link"];
const BUTTON_FORMATS = ["core/bold", "core/italic"];

const LINK_SETTINGS = [
	{ id: "opensInNewTab", title: __("Open in new tab", "wbg-blocks") },
	{ id: "nofollow", title: __("Mark as nofollow", "wbg-blocks") },
];

/* ---------------------------------------------------------------------- */
/* Button (rich text + WP link popover)                                   */
/* ---------------------------------------------------------------------- */

function ButtonField({
	number,
	attributes,
	setAttributes,
	isActive,
	onFocus,
	isLinkOpen,
	setIsLinkOpen,
}) {
	const key = `button${number}`;
	const text = attributes[`${key}Text`];
	const url = attributes[`${key}Url`];
	const opensInNewTab = attributes[`${key}OpensInNewTab`];
	const nofollow = attributes[`${key}Nofollow`];

	// The popover is anchored to the button.
	const [anchor, setAnchor] = useState(null);

	const linkValue = useMemo(
		() => ({ url, opensInNewTab, nofollow }),
		[url, opensInNewTab, nofollow],
	);

	const setLink = ({
		url: nextUrl = "",
		opensInNewTab: nextNewTab = false,
		nofollow: nextNofollow = false,
	} = {}) =>
		setAttributes({
			[`${key}Url`]: nextUrl,
			[`${key}OpensInNewTab`]: !!nextNewTab,
			[`${key}Nofollow`]: !!nextNofollow,
		});

	return (
		<>
			{isActive && (
				<BlockControls group="block">
					<ToolbarButton
						icon="admin-links"
						label={
							url
								? /* translators: %d: button number. */
									sprintf(__("Edit button %d link", "wbg-blocks"), number)
								: /* translators: %d: button number. */
									sprintf(__("Add button %d link", "wbg-blocks"), number)
						}
						onClick={() => setIsLinkOpen(!isLinkOpen)}
						isPressed={!!url || isLinkOpen}
					/>
				</BlockControls>
			)}

			<div
				ref={setAnchor}
				className={`wp-block-button wbg-content-panel__button${
					// Button 2 uses core's Outline style (same as render.php).
					2 === number ? " is-style-outline" : ""
				}${url ? "" : " has-no-link"}`}
				onFocus={onFocus}
			>
				<RichText
					tagName="div"
					className="wp-block-button__link wp-element-button"
					identifier={`${key}Text`}
					value={text}
					onChange={(value) => setAttributes({ [`${key}Text`]: value })}
					/* translators: %d: button number. */
					placeholder={sprintf(
						__("Button %d (optional)", "wbg-blocks"),
						number,
					)}
					allowedFormats={BUTTON_FORMATS}
					withoutInteractiveFormatting
				/>
			</div>

			{isActive && isLinkOpen && (
				<Popover
					placement="bottom"
					anchor={anchor}
					onClose={() => setIsLinkOpen(false)}
					focusOnMount="firstElement"
					shift
				>
					<LinkControl
						value={linkValue}
						onChange={setLink}
						onRemove={() => {
							setLink();
							setIsLinkOpen(false);
						}}
						settings={LINK_SETTINGS}
						forceIsEditingLink={!url}
					/>
				</Popover>
			)}
		</>
	);
}

/* ---------------------------------------------------------------------- */
/* Block                                                                  */
/* ---------------------------------------------------------------------- */

export default function Edit({ attributes, setAttributes, isSelected }) {
	const { subheading, heading, text, imageId, imageUrl, imageAlt } = attributes;

	/* ------------------------------------------------------------------ */
	/* Buttons: which one is being edited                                 */
	/* ------------------------------------------------------------------ */

	const [activeButton, setActiveButton] = useState(null);
	const [isLinkOpen, setIsLinkOpen] = useState(false);

	// Close the link popover when the block is deselected.
	useEffect(() => {
		if (!isSelected) {
			setActiveButton(null);
			setIsLinkOpen(false);
		}
	}, [isSelected]);

	const focusButton = (number) => {
		if (activeButton !== number) {
			setActiveButton(number);
			setIsLinkOpen(false);
		}
	};

	/* ------------------------------------------------------------------ */
	/* Image                                                              */
	/* ------------------------------------------------------------------ */

	const onSelectImage = (media) => {
		if (!media || !media.url) {
			onRemoveImage();
			return;
		}
		setAttributes({
			imageId: media.id,
			imageUrl: media.sizes?.large?.url || media.url,
			imageAlt: media.alt || "",
		});
	};

	const onSelectImageUrl = (url) =>
		setAttributes({ imageId: undefined, imageUrl: url, imageAlt: "" });

	const onRemoveImage = () =>
		setAttributes({ imageId: undefined, imageUrl: "", imageAlt: "" });

	/* ------------------------------------------------------------------ */
	/* Wrapper                                                            */
	/* ------------------------------------------------------------------ */

	const blockProps = useBlockProps({
		className: ["wbg-content-panel", "alignfull"].join(" "),
	});

	// templateLock "all": exactly one Slider - Panel, which can't be removed.
	// The slider and slide blocks set their own locks below this.
	const innerBlocksProps = useInnerBlocksProps(
		{ className: "wbg-content-panel__placeholder" },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			templateLock: "all",
			renderAppender: false,
		},
	);

	return (
		<>
			{imageUrl && (
				<>
					<BlockControls group="other">
						<MediaReplaceFlow
							mediaId={imageId}
							mediaURL={imageUrl}
							allowedTypes={["image"]}
							accept="image/*"
							onSelect={onSelectImage}
							onSelectURL={onSelectImageUrl}
							onReset={onRemoveImage}
							name={__("Replace image", "wbg-blocks")}
						/>
					</BlockControls>
					<InspectorControls>
						<PanelBody title={__("Image", "wbg-blocks")}>
							<TextareaControl
								label={__("Alternative text", "wbg-blocks")}
								help={__(
									"Describe the image for people who can't see it. Leave empty if it's decorative.",
									"wbg-blocks",
								)}
								value={imageAlt}
								onChange={(value) => setAttributes({ imageAlt: value })}
								__nextHasNoMarginBottom
							/>
						</PanelBody>
					</InspectorControls>
				</>
			)}

			<div {...blockProps}>
				<div className="wbg-content-panel__wrapper">
					<div className="wbg-content-panel__content">
						<div className="wbg-content-panel__header">
							<RichText
								tagName="h6"
								className="wbg-content-panel__subheading"
								value={subheading}
								onChange={(value) => setAttributes({ subheading: value })}
								placeholder={__("Subheading (optional)", "wbg-blocks")}
								allowedFormats={HEADING_FORMATS}
							/>
							<RichText
								tagName="h2"
								className="wbg-content-panel__heading h2--alt"
								value={heading}
								onChange={(value) => setAttributes({ heading: value })}
								placeholder={__("Heading", "wbg-blocks")}
								allowedFormats={HEADING_FORMATS}
							/>
						</div>

						<RichText
							tagName="p"
							className="wbg-content-panel__text"
							value={text}
							onChange={(value) => setAttributes({ text: value })}
							placeholder={__("Text (optional)", "wbg-blocks")}
							allowedFormats={TEXT_FORMATS}
						/>

						{imageUrl ? (
							<figure className="wbg-content-panel__image">
								<img src={imageUrl} alt={imageAlt} />
							</figure>
						) : (
							isSelected && (
								<MediaPlaceholder
									icon="format-image"
									labels={{
										title: __("Image (optional)", "wbg-blocks"),
										instructions: __(
											"Upload an image, or pick one from your media library.",
											"wbg-blocks",
										),
									}}
									allowedTypes={["image"]}
									accept="image/*"
									onSelect={onSelectImage}
									onSelectURL={onSelectImageUrl}
								/>
							)
						)}

						<div className="wp-block-buttons wbg-content-panel__buttons">
							{[1, 2].map((number) => (
								<ButtonField
									key={number}
									number={number}
									attributes={attributes}
									setAttributes={setAttributes}
									isActive={isSelected && activeButton === number}
									onFocus={() => focusButton(number)}
									isLinkOpen={isLinkOpen}
									setIsLinkOpen={setIsLinkOpen}
								/>
							))}
						</div>
					</div>
				</div>

				<div {...innerBlocksProps} />
			</div>
		</>
	);
}
