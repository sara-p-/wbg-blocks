/**
 * Content Banner: editor view.
 *
 * The canvas shows one static copy of the heading and button, in a row
 * centred across the full width. The repeating, scrolling version only runs
 * on the front end (view.js). If the row is wider than the canvas, it
 * scrolls sideways.
 *
 * The button's link works like core/button's: the link icon in the block
 * toolbar opens a popover with WordPress's standard link control (search,
 * paste a URL, open in new tab, remove).
 */
import { __ } from "@wordpress/i18n";
import { useEffect, useRef, useState } from "@wordpress/element";
import {
	useBlockProps,
	RichText,
	BlockControls,
	__experimentalLinkControl as LinkControl,
} from "@wordpress/block-editor";
import { Popover, ToolbarButton } from "@wordpress/components";

const HEADING_FORMATS = ["core/bold", "core/italic"];

export default function Edit({ attributes, setAttributes, isSelected }) {
	const { heading, button } = attributes;
	const url = button?.url || "";
	const opensInNewTab = !!button?.opensInNewTab;
	const isURLSet = "" !== url;

	const [isEditingURL, setIsEditingURL] = useState(false);
	const [popoverAnchor, setPopoverAnchor] = useState(null);
	const buttonTextRef = useRef();

	// Close the link popover when the block is deselected.
	useEffect(() => {
		if (!isSelected) {
			setIsEditingURL(false);
		}
	}, [isSelected]);

	const blockProps = useBlockProps({
		className: "wbg-content-banner alignfull",
	});

	const setButton = (changes) =>
		setAttributes({ button: { ...button, ...changes } });

	const startEditing = (event) => {
		event.preventDefault();
		setIsEditingURL(true);
	};

	const unlink = () => {
		setButton({ url: "", opensInNewTab: false });
		setIsEditingURL(false);
		buttonTextRef.current?.focus();
	};

	return (
		<>
			<BlockControls group="block">
				<ToolbarButton
					name="link"
					icon="admin-links"
					label={
						isURLSet
							? __("Edit button link", "wbg-blocks")
							: __("Add button link", "wbg-blocks")
					}
					onClick={startEditing}
					isActive={isURLSet}
				/>
				{isURLSet && (
					<ToolbarButton
						name="unlink"
						icon="editor-unlink"
						label={__("Remove button link", "wbg-blocks")}
						onClick={unlink}
					/>
				)}
			</BlockControls>

			{isSelected && isEditingURL && (
				<Popover
					placement="bottom"
					anchor={popoverAnchor}
					focusOnMount="firstElement"
					shift
					onClose={() => {
						setIsEditingURL(false);
						buttonTextRef.current?.focus();
					}}
				>
					<LinkControl
						value={{ url, opensInNewTab }}
						onChange={({ url: newURL = "", opensInNewTab: newOpensInNewTab }) =>
							setButton({
								url: newURL,
								opensInNewTab: !!newOpensInNewTab,
							})
						}
						onRemove={unlink}
						forceIsEditingLink={!isURLSet}
					/>
				</Popover>
			)}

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

						<div
							ref={setPopoverAnchor}
							className={[
								"wp-block-button",
								"wbg-content-banner__button",
								button?.text ? "" : "is-empty",
							]
								.filter(Boolean)
								.join(" ")}
						>
							<RichText
								ref={buttonTextRef}
								identifier="button"
								tagName="div"
								className="wp-block-button__link wp-element-button"
								aria-label={__("Button text", "wbg-blocks")}
								value={button?.text || ""}
								onChange={(text) => setButton({ text })}
								placeholder={__("Button text…", "wbg-blocks")}
								allowedFormats={[]}
								withoutInteractiveFormatting
								disableLineBreaks
							/>
						</div>
					</div>
				</div>
			</div>
		</>
	);
}
