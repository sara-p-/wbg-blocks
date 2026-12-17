/**
 * Content - Accordion Styled: editor view.
 *
 * Dynamic block: front-end markup comes from render.php. The block's save()
 * (in index.js) returns <InnerBlocks.Content /> so the accordion items are
 * stored and passed to render.php as $content.
 */
import { __ } from "@wordpress/i18n";
import { useState } from "@wordpress/element";
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	InnerBlocks,
	RichText,
	MediaUpload,
	MediaUploadCheck,
} from "@wordpress/block-editor";
import {
	PanelBody,
	Button,
	// Still exported under the experimental names in most WP versions.
	__experimentalHStack as HStack,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
} from "@wordpress/components";

const ALLOWED_BLOCKS = ["wbg-blocks/wbg-content-accordion-item"];
const TEMPLATE = [["wbg-blocks/wbg-content-accordion-item"]];

// Default overlap image, used when none is chosen in the sidebar.
// Root-relative so it works on any domain; render.php builds the full URL
// from the site's uploads folder.
const DEFAULT_OVERLAP_IMAGE_URL = "/wp-content/uploads/2026/12/FAQ-vector.svg";

// Turns a saved style value into CSS: "var:preset|spacing|60" becomes
// "var(--wp--preset--spacing--60)"; plain values ("40px") pass through.
const toCssValue = (value) => {
	if (!value || typeof value !== "string") {
		return undefined;
	}
	if (value.startsWith("var:")) {
		return `var(--wp--${value.slice(4).split("|").join("--")})`;
	}
	return value;
};

export default function Edit({ attributes, setAttributes }) {
	const {
		subheading,
		heading,
		colorMode,
		overlapImageId,
		overlapImageUrl,
		style,
	} = attributes;

	// Top padding, passed to the CSS so the mobile image can be placed
	// relative to the top of the green box.
	const padTop = toCssValue(style?.spacing?.padding?.top);

	const hasCustomImage = !!overlapImageUrl;
	const imageUrl = overlapImageUrl || DEFAULT_OVERLAP_IMAGE_URL;

	// The image's shape (width ÷ height), measured once it loads. The
	// placeholder uses it to reserve the image's height (render.php works it
	// out from the file instead).
	const [imageRatio, setImageRatio] = useState();

	const onImageLoad = (event) => {
		const img = event.currentTarget;
		const { width, height } = img.getBoundingClientRect();
		const ratio =
			width && height
				? width / height
				: img.naturalWidth && img.naturalHeight
					? img.naturalWidth / img.naturalHeight
					: undefined;
		setImageRatio(ratio ? Number(ratio.toFixed(4)) : undefined);
	};

	const onSelectImage = (media) =>
		setAttributes({
			overlapImageId: media?.id || 0,
			overlapImageUrl: media?.url || "",
		});

	const onResetImage = () =>
		setAttributes({ overlapImageId: 0, overlapImageUrl: "" });

	const classes = ["wbg-content-accordion-styled", "alignfull"];
	if (colorMode === "light") {
		classes.push("is-color-mode--light");
	}

	// Padding and background color are applied by the native block supports.
	const blockProps = useBlockProps({
		className: classes.join(" "),
		style: {
			...(padTop && { "--wbg-pad-top": padTop }),
			...(imageRatio && { "--wbg-image-ratio": imageRatio }),
		},
	});

	const innerBlocksProps = useInnerBlocksProps(
		{ className: "wbg-content-accordion-styled__items" },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			orientation: "vertical",
			renderAppender: InnerBlocks.ButtonBlockAppender,
		},
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Settings", "wbg-blocks")}>
					<ToggleGroupControl
						label={__("Color Mode", "wbg-blocks")}
						value={colorMode}
						onChange={(value) => setAttributes({ colorMode: value })}
						isBlock
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					>
						<ToggleGroupControlOption
							value="light"
							label={__("Light", "wbg-blocks")}
						/>
						<ToggleGroupControlOption
							value="dark"
							label={__("Dark", "wbg-blocks")}
						/>
					</ToggleGroupControl>
				</PanelBody>

				<PanelBody title={__("Overlap Image", "wbg-blocks")}>
					<MediaUploadCheck>
						<MediaUpload
							onSelect={onSelectImage}
							allowedTypes={["image"]}
							value={overlapImageId || undefined}
							render={({ open }) => (
								<Button
									onClick={open}
									className="wbg-content-accordion-styled__image-picker"
									aria-label={__("Choose overlap image", "wbg-blocks")}
									style={{
										display: "block",
										width: "100%",
										height: "auto",
										padding: 8,
										border: "1px solid #ddd",
										borderRadius: 2,
									}}
								>
									<img
										src={imageUrl}
										alt=""
										style={{
											display: "block",
											maxWidth: "100%",
											maxHeight: 160,
											margin: "0 auto",
										}}
									/>
								</Button>
							)}
						/>

						<HStack justify="flex-start" spacing={2} style={{ marginTop: 12 }}>
							<MediaUpload
								onSelect={onSelectImage}
								allowedTypes={["image"]}
								value={overlapImageId || undefined}
								render={({ open }) => (
									<Button
										variant="secondary"
										onClick={open}
										__next40pxDefaultSize
									>
										{hasCustomImage
											? __("Replace", "wbg-blocks")
											: __("Choose image", "wbg-blocks")}
									</Button>
								)}
							/>
							{hasCustomImage && (
								<Button
									variant="tertiary"
									isDestructive
									onClick={onResetImage}
									__next40pxDefaultSize
								>
									{__("Reset to default", "wbg-blocks")}
								</Button>
							)}
						</HStack>
					</MediaUploadCheck>
				</PanelBody>
			</InspectorControls>

			<div {...blockProps}>
				<img
					className="wbg-content-accordion-styled__media"
					src={imageUrl}
					alt=""
					draggable={false}
					onLoad={onImageLoad}
				/>

				<div className="wbg-content-accordion-styled__wrapper">
					<div className="wbg-content-accordion-styled__column">
						<div className="wbg-content-accordion-styled__header">
							<div
								className="wbg-content-accordion-styled__placeholder"
								aria-hidden="true"
							>
								{/* Empty box with the image's shape: gives the row the image's height. */}
								<div className="wbg-content-accordion-styled__spacer" />
							</div>

							<div className="wbg-content-accordion-styled__content">
								<RichText
									tagName="h2"
									className="wbg-content-accordion-styled__subheading fake--h6"
									value={subheading}
									onChange={(value) => setAttributes({ subheading: value })}
									placeholder={__("Subheading…", "wbg-blocks")}
									allowedFormats={[]}
									withoutInteractiveFormatting
								/>
								<RichText
									tagName="h2"
									className="wp-block-heading h2--alt wbg-content-accordion-styled__heading"
									value={heading}
									onChange={(value) => setAttributes({ heading: value })}
									placeholder={__("Heading…", "wbg-blocks")}
									allowedFormats={["core/bold", "core/italic"]}
									withoutInteractiveFormatting
								/>
							</div>
						</div>

						<div {...innerBlocksProps} />
					</div>
				</div>
			</div>
		</>
	);
}
