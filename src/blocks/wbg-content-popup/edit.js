/**
 * Popup: editor view.
 *
 * The canvas shows the popup's panel inline (not as a real modal, which
 * would cover the editor), with a label bar so it's clear this content
 * opens as a popup on the front end. The content is ordinary blocks.
 *
 * Sidebar settings:
 * - Show popup: switch it off without removing the block.
 * - Delay: seconds after the page loads before it opens.
 * - Message version: visitors who closed the popup don't see it again.
 *   Changing the version shows it to everyone again (use this when the
 *   message changes).
 * - Screen reader label: what screen readers announce when it opens.
 */
import { __, sprintf, _n } from "@wordpress/i18n";
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from "@wordpress/block-editor";
import {
	PanelBody,
	ToggleControl,
	RangeControl,
	TextControl,
	Notice,
} from "@wordpress/components";

const ALLOWED_BLOCKS = [
	"core/heading",
	"core/paragraph",
	"core/list",
	"core/buttons",
	"core/image",
	"core/separator",
	"core/spacer",
];

const TEMPLATE = [
	[
		"core/heading",
		{
			level: 2,
			placeholder: __("Welcome to our new website", "wbg-blocks"),
		},
	],
	[
		"core/paragraph",
		{
			placeholder: __(
				"Tell visitors what's new, and where to find things…",
				"wbg-blocks",
			),
		},
	],
	["core/buttons"],
];

export default function Edit({ attributes, setAttributes }) {
	const { enabled, delay, version, label } = attributes;

	const blockProps = useBlockProps({
		className: [
			"wbg-content-popup",
			"is-editor-preview",
			enabled ? "" : "is-disabled",
		]
			.filter(Boolean)
			.join(" "),
	});

	const innerBlocksProps = useInnerBlocksProps(
		{ className: "wbg-content-popup__content" },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			templateLock: false,
		},
	);

	const status = enabled
		? sprintf(
				/* translators: %s: number of seconds. */
				_n(
					"Opens %s second after the page loads",
					"Opens %s seconds after the page loads",
					delay,
					"wbg-blocks",
				),
				delay,
			)
		: __("Turned off: not showing on the site", "wbg-blocks");

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Popup settings", "wbg-blocks")}>
					<ToggleControl
						label={__("Show popup", "wbg-blocks")}
						checked={!!enabled}
						onChange={(value) => setAttributes({ enabled: value })}
						__nextHasNoMarginBottom
					/>

					<RangeControl
						label={__("Delay (seconds)", "wbg-blocks")}
						value={delay}
						onChange={(value) => setAttributes({ delay: value ?? 0 })}
						min={0}
						max={10}
						step={0.5}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>

					<TextControl
						label={__("Message version", "wbg-blocks")}
						value={version}
						onChange={(value) => setAttributes({ version: value })}
						help={__(
							"Visitors who close the popup won't see it again. Change this (for example from 1 to 2) to show an updated message to everyone.",
							"wbg-blocks",
						)}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>

					<TextControl
						label={__("Screen reader label", "wbg-blocks")}
						value={label}
						onChange={(value) => setAttributes({ label: value })}
						help={__(
							"Announced by screen readers when the popup opens.",
							"wbg-blocks",
						)}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
				</PanelBody>
			</InspectorControls>

			<div {...blockProps}>
				<div className="wbg-content-popup__editor-bar">
					<span className="wbg-content-popup__editor-title">
						{__("Popup", "wbg-blocks")}
					</span>
					<span className="wbg-content-popup__editor-status">{status}</span>
				</div>

				{!enabled && (
					<Notice status="warning" isDismissible={false}>
						{__(
							"This popup is turned off. Switch on “Show popup” in the sidebar to show it on the site.",
							"wbg-blocks",
						)}
					</Notice>
				)}

				<div className="wbg-content-popup__panel">
					<span className="wbg-content-popup__close" aria-hidden="true">
						<svg viewBox="0 0 24 24" focusable="false">
							<path d="M6 6l12 12M18 6L6 18" />
						</svg>
					</span>
					<div {...innerBlocksProps} />
				</div>
			</div>
		</>
	);
}
