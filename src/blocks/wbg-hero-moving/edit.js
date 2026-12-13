/**
 * Hero - Moving: editor view.
 *
 * The canvas shows the block as it looks once the scroll animation has
 * finished: the pill-framed video, the overlapping image, heading 2, the
 * text and the two optional buttons. Everything that only appears before
 * the animation (the subheading and heading 1) and the media are set in
 * the sidebar. Button links use the same link popover as core buttons:
 * click into a button, then use the Link button in the toolbar (or ⌘K).
 */
import { __ } from "@wordpress/i18n";
import { useRef, useState } from "@wordpress/element";
import {
	useBlockProps,
	RichText,
	InspectorControls,
	BlockControls,
	MediaUpload,
	MediaUploadCheck,
	__experimentalLinkControl as LinkControl,
} from "@wordpress/block-editor";
import {
	PanelBody,
	BaseControl,
	Button,
	Popover,
	ToolbarButton,
} from "@wordpress/components";
import { link, linkOff } from "@wordpress/icons";
import { displayShortcut, isKeyboardEvent } from "@wordpress/keycodes";

const HEADING_FORMATS = ["core/bold", "core/italic"];
const TEXT_FORMATS = ["core/bold", "core/italic", "core/link"];

// Button 1 uses the default button style, button 2 the theme's
// "outline-light" style variation.
const BUTTONS = [
	{
		key: "button1",
		className: "",
		label: __("Button 1 (solid)", "wbg-blocks"),
	},
	{
		key: "button2",
		className: "is-style-outline-light",
		label: __("Button 2 (outline)", "wbg-blocks"),
	},
];

/**
 * A rich-text field for the sidebar, styled like a text input.
 *
 * @param {Object}   props
 * @param {string}   props.label       Field label.
 * @param {string}   props.value       Field value (HTML).
 * @param {Function} props.onChange    Change handler.
 * @param {string}   props.placeholder Placeholder text.
 * @param {string}   props.help        Optional help text.
 */
function SidebarRichText({ label, value, onChange, placeholder, help }) {
	return (
		<BaseControl __nextHasNoMarginBottom help={help}>
			<BaseControl.VisualLabel>{label}</BaseControl.VisualLabel>
			<RichText
				tagName="div"
				className="components-text-control__input wbg-hero-moving__sidebar-field"
				aria-label={label}
				value={value}
				onChange={onChange}
				placeholder={placeholder}
				allowedFormats={HEADING_FORMATS}
				disableLineBreaks
			/>
		</BaseControl>
	);
}

/**
 * Media picker for the sidebar: preview, choose / replace, remove.
 *
 * @param {Object}   props
 * @param {string}   props.type     "video" or "image".
 * @param {Object}   props.media    Stored media attribute ({ id, url }).
 * @param {Function} props.onSelect Called with the selected attachment.
 * @param {Function} props.onRemove Called when the media is removed.
 */
function SidebarMediaField({ type, media, onSelect, onRemove }) {
	const hasMedia = !!media?.url;

	return (
		<MediaUploadCheck>
			<MediaUpload
				allowedTypes={[type]}
				value={media?.id}
				onSelect={onSelect}
				render={({ open }) => (
					<div className="wbg-hero-moving__media-field">
						{hasMedia && type === "video" && (
							<video
								className="wbg-hero-moving__media-preview"
								src={`${media.url}#t=0.1`}
								muted
								playsInline
								preload="metadata"
							/>
						)}
						{hasMedia && type === "image" && (
							<img
								className="wbg-hero-moving__media-preview is-image"
								src={media.url}
								alt=""
							/>
						)}
						<div className="wbg-hero-moving__media-actions">
							<Button variant="secondary" onClick={open}>
								{hasMedia
									? __("Replace", "wbg-blocks")
									: type === "video"
										? __("Choose video", "wbg-blocks")
										: __("Choose image", "wbg-blocks")}
							</Button>
							{hasMedia && (
								<Button variant="tertiary" isDestructive onClick={onRemove}>
									{__("Remove", "wbg-blocks")}
								</Button>
							)}
						</div>
					</div>
				)}
			/>
		</MediaUploadCheck>
	);
}

/**
 * Keep only what the block needs from a media-library attachment.
 *
 * @param {Object} media Attachment from the media modal.
 * @return {Object} { id, url, mime }
 */
function toVideo(media) {
	return { id: media.id, url: media.url, mime: media.mime };
}

/**
 * The image is always shown at 341 × 262, so the editor preview uses the
 * "large" size when there is one. The front end uses srcset.
 *
 * @param {Object} media Attachment from the media modal.
 * @return {Object} { id, url }
 */
function toImage(media) {
	return {
		id: media.id,
		url: media.sizes?.large?.url || media.url,
	};
}

export default function Edit({ attributes, setAttributes, isSelected }) {
	const { subheading, heading1, heading2, text, video, overlapImage, poster } =
		attributes;

	// The button being edited ("button1" / "button2"), if any, and whether
	// its link popover is open. The popover is anchored to that button.
	const [activeButton, setActiveButton] = useState(null);
	const [isEditingLink, setIsEditingLink] = useState(false);
	const buttonRefs = useRef({});

	const activeUrl = activeButton ? attributes[activeButton]?.url : "";
	const showLinkPopover = isSelected && !!activeButton && isEditingLink;

	const focusButton = (key) => {
		if (key !== activeButton) {
			setActiveButton(key);
			setIsEditingLink(false);
		}
	};

	const leaveButtons = () => {
		setActiveButton(null);
		setIsEditingLink(false);
	};

	const blockProps = useBlockProps({
		className: "wbg-hero-moving alignfull",
	});

	const setButton = (key, changes) =>
		setAttributes({ [key]: { ...attributes[key], ...changes } });

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Intro (before scrolling)", "wbg-blocks")}>
					<p className="wbg-hero-moving__panel-help">
						{__(
							"Shown over the full-screen video before the visitor scrolls. Heading 1 is the page's h1 on the front end.",
							"wbg-blocks",
						)}
					</p>
					<SidebarRichText
						label={__("Subheading", "wbg-blocks")}
						value={subheading}
						onChange={(value) => setAttributes({ subheading: value })}
						placeholder={__("Welcome Home", "wbg-blocks")}
					/>
					<SidebarRichText
						label={__("Heading 1", "wbg-blocks")}
						value={heading1}
						onChange={(value) => setAttributes({ heading1: value })}
						placeholder={__("Born & Blooming.", "wbg-blocks")}
						help={__(
							"To italicize words, select them and press Ctrl+I (⌘I on a Mac). Ctrl+B / ⌘B makes them bold.",
							"wbg-blocks",
						)}
					/>
				</PanelBody>

				<PanelBody title={__("Video", "wbg-blocks")}>
					<p className="wbg-hero-moving__panel-help">
						{__(
							"Plays muted and looped behind the content. Use a short, compressed MP4 (1920 × 1080, under about 6 MB).",
							"wbg-blocks",
						)}
					</p>
					<SidebarMediaField
						type="video"
						media={video}
						onSelect={(media) => setAttributes({ video: toVideo(media) })}
						onRemove={() => setAttributes({ video: {} })}
					/>
					<p className="wbg-hero-moving__panel-help">
						{__(
							"Poster image: shown while the video loads, and instead of it for visitors who turn off motion. Use a still frame from the video, at the same size, saved as WebP.",
							"wbg-blocks",
						)}
					</p>
					<SidebarMediaField
						type="image"
						media={poster}
						onSelect={(media) =>
							setAttributes({ poster: { id: media.id, url: media.url } })
						}
						onRemove={() => setAttributes({ poster: {} })}
					/>
				</PanelBody>

				<PanelBody title={__("Overlapping image", "wbg-blocks")}>
					<p className="wbg-hero-moving__panel-help">
						{__(
							"Decorative, shown at 341 × 262 over the top-left of the video. A cut-out PNG or WebP with transparency works best.",
							"wbg-blocks",
						)}
					</p>
					<SidebarMediaField
						type="image"
						media={overlapImage}
						onSelect={(media) =>
							setAttributes({ overlapImage: toImage(media) })
						}
						onRemove={() => setAttributes({ overlapImage: {} })}
					/>
				</PanelBody>
			</InspectorControls>

			{activeButton && isSelected && (
				<BlockControls group="block">
					{activeUrl ? (
						<ToolbarButton
							icon={linkOff}
							label={__("Unlink", "wbg-blocks")}
							shortcut={displayShortcut.primaryShift("k")}
							isActive
							onClick={() => {
								setButton(activeButton, { url: "", opensInNewTab: false });
								setIsEditingLink(false);
							}}
						/>
					) : null}
					<ToolbarButton
						icon={link}
						label={__("Link", "wbg-blocks")}
						shortcut={displayShortcut.primary("k")}
						isPressed={isEditingLink}
						onClick={() => setIsEditingLink((open) => !open)}
					/>
				</BlockControls>
			)}

			{showLinkPopover && (
				<Popover
					placement="bottom"
					anchor={buttonRefs.current[activeButton]}
					onClose={() => setIsEditingLink(false)}
					focusOnMount={activeUrl ? "firstElement" : false}
					shift
				>
					<LinkControl
						value={{
							url: activeUrl,
							opensInNewTab: !!attributes[activeButton]?.opensInNewTab,
						}}
						onChange={({ url = "", opensInNewTab = false }) =>
							setButton(activeButton, { url, opensInNewTab })
						}
						onRemove={() => {
							setButton(activeButton, { url: "", opensInNewTab: false });
							setIsEditingLink(false);
						}}
						forceIsEditingLink={!activeUrl}
					/>
				</Popover>
			)}

			<div {...blockProps}>
				<div className="wbg-hero-moving__stage">
					<div className="wbg-hero-moving__wrapper">
						<div className="wbg-hero-moving__pill" onFocus={leaveButtons}>
							<div
								className={`wbg-hero-moving__pill-media${
									video?.url ? "" : " is-empty"
								}`}
							>
								{video?.url ? (
									<video
										className="wbg-hero-moving__video"
										src={`${video.url}#t=0.1`}
										poster={poster?.url || undefined}
										muted
										loop
										playsInline
										preload="metadata"
										aria-hidden="true"
									/>
								) : (
									<MediaUploadCheck>
										<MediaUpload
											allowedTypes={["video"]}
											onSelect={(media) =>
												setAttributes({ video: toVideo(media) })
											}
											render={({ open }) => (
												<Button variant="secondary" onClick={open}>
													{__("Choose video", "wbg-blocks")}
												</Button>
											)}
										/>
									</MediaUploadCheck>
								)}
							</div>

							<div
								className={`wbg-hero-moving__overlap${
									overlapImage?.url ? "" : " is-empty"
								}`}
							>
								{overlapImage?.url ? (
									<img src={overlapImage.url} alt="" />
								) : (
									<MediaUploadCheck>
										<MediaUpload
											allowedTypes={["image"]}
											onSelect={(media) =>
												setAttributes({ overlapImage: toImage(media) })
											}
											render={({ open }) => (
												<Button variant="secondary" onClick={open}>
													{__("Choose image", "wbg-blocks")}
												</Button>
											)}
										/>
									</MediaUploadCheck>
								)}
							</div>
						</div>

						<div className="wbg-hero-moving__body" onFocus={leaveButtons}>
							<div className="wbg-hero-moving__outro">
								<RichText
									identifier="heading2"
									tagName="h1"
									className="wp-block-heading wbg-hero-moving__heading2"
									value={heading2}
									onChange={(value) => setAttributes({ heading2: value })}
									placeholder={__("Heading 2…", "wbg-blocks")}
									allowedFormats={HEADING_FORMATS}
								/>
								<RichText
									identifier="text"
									tagName="p"
									className="wbg-hero-moving__text"
									value={text}
									onChange={(value) => setAttributes({ text: value })}
									placeholder={__("Text…", "wbg-blocks")}
									allowedFormats={TEXT_FORMATS}
								/>
							</div>
						</div>

						<div className="wp-block-buttons wbg-hero-moving__buttons">
							{BUTTONS.map(({ key, className }) => (
								<div
									key={key}
									ref={(node) => {
										buttonRefs.current[key] = node;
									}}
									onFocus={() => focusButton(key)}
									onKeyDown={(event) => {
										if (isKeyboardEvent.primary(event, "k")) {
											event.preventDefault();
											setIsEditingLink(true);
										} else if (
											isKeyboardEvent.primaryShift(event, "k") &&
											attributes[key]?.url
										) {
											event.preventDefault();
											setButton(key, { url: "", opensInNewTab: false });
											setIsEditingLink(false);
										}
									}}
									className={[
										"wp-block-button",
										className,
										attributes[key]?.text ? "" : "is-empty",
										attributes[key]?.url ? "" : "has-no-link",
									]
										.filter(Boolean)
										.join(" ")}
								>
									<RichText
										identifier={key}
										tagName="div"
										className="wp-block-button__link wp-element-button"
										value={attributes[key]?.text || ""}
										onChange={(value) => setButton(key, { text: value })}
										placeholder={__("Button text…", "wbg-blocks")}
										allowedFormats={[]}
										withoutInteractiveFormatting
										disableLineBreaks
									/>
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</>
	);
}
