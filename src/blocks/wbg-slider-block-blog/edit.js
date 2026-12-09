/**
 * Slider - Block - Blog: editor view.
 *
 * Same block as Slider - Block - Post (heading row, slides, dots, Play/Pause,
 * button), but the slides are blog posts. The query settings are the same:
 * categories, tags, number, order, offset and "exclude the current post".
 * The Slide - Block - Blog block is added once, as the only inner block, and
 * is the template for every slide:
 *
 * - The first post shows in the real inner block, passed in through block
 *   context (postId), the same way core's Post Template block does it.
 * - Every other post is a server-rendered preview of the same block.
 *
 * As in Slider - Block, the slides sit side by side in a horizontally
 * scrolling row. Snapping, arrows and autoplay only apply on the front end
 * (see render.php / view.js).
 *
 * The editor lists posts and terms through the REST API. Posts, categories
 * and tags have show_in_rest on by default.
 */
import { __ } from "@wordpress/i18n";
import { useMemo, useState } from "@wordpress/element";
import { useSelect } from "@wordpress/data";
import { useDebounce } from "@wordpress/compose";
import { decodeEntities } from "@wordpress/html-entities";
import { store as coreStore } from "@wordpress/core-data";
import {
	useBlockProps,
	useInnerBlocksProps,
	BlockContextProvider,
	InspectorControls,
	BlockControls,
	AlignmentControl,
	RichText,
	store as blockEditorStore,
	__experimentalLinkControl as LinkControl,
} from "@wordpress/block-editor";
import {
	FormTokenField,
	PanelBody,
	Popover,
	RangeControl,
	SelectControl,
	Spinner,
	ToggleControl,
	ToolbarButton,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
	__experimentalVStack as VStack,
} from "@wordpress/components";
import { prependHTTP } from "@wordpress/url";
import ServerSideRender from "@wordpress/server-side-render";

const SLIDE_BLOCK = "wbg-blocks/wbg-slide-block-blog";
const ALLOWED_BLOCKS = [SLIDE_BLOCK];
const TEMPLATE = [[SLIDE_BLOCK]];

const HEADING_TYPES = ["1-col", "2-col"];

const HEADING_FORMATS = ["core/bold", "core/italic"];

const LINK_SETTINGS = [
	{ id: "opensInNewTab", title: __("Open in new tab", "wbg-blocks") },
	{ id: "nofollow", title: __("Mark as nofollow", "wbg-blocks") },
];

// Keep in step with the wbg_slider_block_blog_post_types filter in
// render.php. With only one option, the Post type menu is hidden.
const POST_TYPE_OPTIONS = [{ label: __("Posts", "wbg-blocks"), value: "post" }];

// "orderBy/order" pairs.
const ORDER_OPTIONS = [
	{ label: __("Newest to oldest", "wbg-blocks"), value: "date/desc" },
	{ label: __("Oldest to newest", "wbg-blocks"), value: "date/asc" },
	{ label: __("A → Z", "wbg-blocks"), value: "title/asc" },
	{ label: __("Z → A", "wbg-blocks"), value: "title/desc" },
	{ label: __("Recently updated", "wbg-blocks"), value: "modified/desc" },
	{ label: __("Random", "wbg-blocks"), value: "rand/desc" },
];

const MAX_POSTS = 20; // Same cap as render.php.
const MAX_OFFSET = 20;
const TERM_SUGGESTIONS = 20;
const EMPTY_ARRAY = [];

/* ---------------------------------------------------------------------- */
/* Term picker (one per taxonomy: categories, tags, ...)                  */
/* ---------------------------------------------------------------------- */

function TermControl({ taxonomy, value, onChange }) {
	const [search, setSearch] = useState("");
	const debouncedSearch = useDebounce(setSearch, 250);

	const { suggestions, selected } = useSelect(
		(select) => {
			const { getEntityRecords } = select(coreStore);
			const base = { _fields: "id,name", context: "view" };

			return {
				suggestions:
					getEntityRecords("taxonomy", taxonomy.slug, {
						...base,
						search,
						orderby: "count",
						order: "desc",
						per_page: TERM_SUGGESTIONS,
					}) || EMPTY_ARRAY,
				selected: value.length
					? getEntityRecords("taxonomy", taxonomy.slug, {
							...base,
							include: value,
							per_page: value.length,
						}) || EMPTY_ARRAY
					: EMPTY_ARRAY,
			};
		},
		[taxonomy.slug, search, value],
	);

	// Selected terms, in the order they were picked.
	const tokens = value
		.map((id) => selected.find((term) => term.id === id))
		.filter(Boolean)
		.map((term) => ({ id: term.id, value: decodeEntities(term.name) }));

	// Tokens are either { id, value } (already picked) or a typed/suggested
	// name, which is matched back to a term.
	const onTokensChange = (newTokens) => {
		const known = [...selected, ...suggestions];
		const ids = newTokens
			.map((token) => {
				if (token && "object" === typeof token && token.id) {
					return token.id;
				}
				const name = String("object" === typeof token ? token.value : token)
					.trim()
					.toLowerCase();
				const match = known.find(
					(term) => decodeEntities(term.name).toLowerCase() === name,
				);
				return match ? match.id : null;
			})
			.filter(Boolean);

		onChange([...new Set(ids)]);
	};

	return (
		<FormTokenField
			label={decodeEntities(taxonomy.name)}
			value={tokens}
			suggestions={suggestions.map((term) => decodeEntities(term.name))}
			onInputChange={debouncedSearch}
			onChange={onTokensChange}
			maxSuggestions={TERM_SUGGESTIONS}
			__experimentalShowHowTo={false}
			__next40pxDefaultSize
			__nextHasNoMarginBottom
		/>
	);
}

/* ---------------------------------------------------------------------- */
/* Slides                                                                 */
/* ---------------------------------------------------------------------- */

// The one real slide block. Rendered inside a BlockContextProvider so it
// gets the first post's ID.
function SlideInnerBlocks() {
	const innerBlocksProps = useInnerBlocksProps(
		{
			className:
				"wbg-slider-block-blog__editor-slide wbg-slider-block-blog__editor-slide--template",
		},
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			// Exactly one slide block: it can't be removed, moved or added to.
			templateLock: "all",
			renderAppender: false,
		},
	);

	return <div {...innerBlocksProps} />;
}

// Every other post: a look-only render of the slide block.
function SlidePreview({ postId }) {
	const urlQueryArgs = useMemo(() => ({ post_id: postId }), [postId]);

	return (
		<div
			className="wbg-slider-block-blog__editor-slide wbg-slider-block-blog__editor-slide--preview"
			aria-hidden="true"
		>
			<ServerSideRender block={SLIDE_BLOCK} urlQueryArgs={urlQueryArgs} />
		</div>
	);
}

export default function Edit({
	attributes,
	setAttributes,
	clientId,
	isSelected,
}) {
	const {
		heading,
		headingAlign,
		text,
		textAlign,
		autoplay,
		"button-text": buttonText,
		"button-link": buttonLink,
		"button-opens-in-new-tab": opensInNewTab,
		"button-nofollow": nofollow,
		postType,
		taxQuery,
		perPage,
		offset,
		orderBy,
		order,
		excludeCurrent,
	} = attributes;

	const headingType = HEADING_TYPES.includes(attributes.headingType)
		? attributes.headingType
		: "1-col";

	const [isEditingLink, setIsEditingLink] = useState(false);
	const [popoverAnchor, setPopoverAnchor] = useState(null);

	// The toolbar's alignment control follows the field being edited: it
	// aligns the text while the cursor is in the text field, and the heading
	// otherwise.
	const isEditingText = useSelect(
		(select) => {
			const selection = select(blockEditorStore).getSelectionStart();
			return (
				selection?.clientId === clientId && selection?.attributeKey === "text"
			);
		},
		[clientId],
	);

	/* ------------------------------------------------------------------ */
	/* Query                                                              */
	/* ------------------------------------------------------------------ */

	const { allTaxonomies, currentPostId } = useSelect(
		(select) => ({
			allTaxonomies: select(coreStore).getTaxonomies({
				type: postType,
				per_page: -1,
			}),
			currentPostId: select("core/editor")?.getCurrentPostId?.(),
		}),
		[postType],
	);

	// Categories, tags and any other public taxonomy on this post type.
	const taxonomies = useMemo(
		() =>
			(allTaxonomies || []).filter(
				(taxonomy) => taxonomy.visibility?.publicly_queryable,
			),
		[allTaxonomies],
	);

	// Same query as render.php, in REST API terms.
	const query = useMemo(() => {
		const isRandom = "rand" === orderBy;
		const args = {
			per_page: perPage,
			offset,
			// The REST API can't order randomly, so the preview shows newest
			// first. The front end is still random.
			orderby: isRandom ? "date" : orderBy,
			order: isRandom ? "desc" : order,
			_fields: "id",
		};

		taxonomies.forEach((taxonomy) => {
			const ids = taxQuery?.[taxonomy.slug];
			if (ids?.length) {
				args[taxonomy.rest_base] = ids;
			}
		});

		if (excludeCurrent && Number.isInteger(currentPostId)) {
			args.exclude = [currentPostId];
		}

		return args;
	}, [
		perPage,
		offset,
		orderBy,
		order,
		taxQuery,
		taxonomies,
		excludeCurrent,
		currentPostId,
	]);

	const { posts, isLoading } = useSelect(
		(select) => {
			const { getEntityRecords, hasFinishedResolution } = select(coreStore);
			const args = ["postType", postType, query];

			return {
				posts: getEntityRecords(...args),
				isLoading: !hasFinishedResolution("getEntityRecords", args),
			};
		},
		[postType, query],
	);

	const postIds = useMemo(() => (posts || []).map((post) => post.id), [posts]);
	const slideCount = postIds.length;

	// First post -> the real slide block. postId is null when there are no
	// posts, so the slide doesn't fall back to the page being edited.
	const slideContext = useMemo(
		() => ({ postId: postIds[0] ?? null, postType }),
		[postIds, postType],
	);

	/* ------------------------------------------------------------------ */
	/* Settings                                                           */
	/* ------------------------------------------------------------------ */

	const setTerms = (taxonomySlug, ids) => {
		const next = { ...taxQuery };
		if (ids.length) {
			next[taxonomySlug] = ids;
		} else {
			delete next[taxonomySlug];
		}
		setAttributes({ taxQuery: next });
	};

	const unlink = () => {
		setAttributes({
			"button-link": "",
			"button-opens-in-new-tab": false,
			"button-nofollow": false,
		});
		setIsEditingLink(false);
	};

	/* ------------------------------------------------------------------ */
	/* Markup                                                             */
	/* ------------------------------------------------------------------ */

	const blockProps = useBlockProps({
		className: "wbg-slider-block-blog wbg-slider-block-blog--editor alignfull",
	});

	const headingClassName = [
		"wp-block-heading",
		"wbg-slider-block-blog__heading",
		headingAlign ? `has-text-align-${headingAlign}` : "",
	]
		.filter(Boolean)
		.join(" ");

	const textClassName = [
		"wbg-slider-block-blog__text",
		textAlign ? `has-text-align-${textAlign}` : "",
	]
		.filter(Boolean)
		.join(" ");

	const headingField = (
		<RichText
			identifier="heading"
			tagName="h2"
			className={headingClassName}
			value={heading}
			onChange={(value) => setAttributes({ heading: value })}
			allowedFormats={HEADING_FORMATS}
			placeholder={__("Heading (optional)…", "wbg-blocks")}
		/>
	);

	const textField = (
		<RichText
			identifier="text"
			tagName="p"
			className={textClassName}
			value={text}
			onChange={(value) => setAttributes({ text: value })}
			placeholder={__("Text (optional)…", "wbg-blocks")}
		/>
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Posts", "wbg-blocks")}>
					<VStack spacing={4}>
						{POST_TYPE_OPTIONS.length > 1 && (
							<SelectControl
								label={__("Post type", "wbg-blocks")}
								value={postType}
								options={POST_TYPE_OPTIONS}
								// Categories/tags belong to a post type, so they're
								// cleared when it changes.
								onChange={(value) =>
									setAttributes({ postType: value, taxQuery: {} })
								}
								__next40pxDefaultSize
								__nextHasNoMarginBottom
							/>
						)}
						<RangeControl
							label={__("Number of posts", "wbg-blocks")}
							value={perPage}
							onChange={(value) => setAttributes({ perPage: value ?? 6 })}
							min={1}
							max={MAX_POSTS}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						<SelectControl
							label={__("Order", "wbg-blocks")}
							value={`${orderBy}/${order}`}
							options={ORDER_OPTIONS}
							onChange={(value) => {
								const [nextOrderBy, nextOrder] = value.split("/");
								setAttributes({ orderBy: nextOrderBy, order: nextOrder });
							}}
							help={
								"rand" === orderBy
									? __(
											"Random order is used on the live site. The editor preview shows newest first.",
											"wbg-blocks",
										)
									: undefined
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						<RangeControl
							label={__("Offset", "wbg-blocks")}
							help={__(
								"Skip this many posts before the first slide.",
								"wbg-blocks",
							)}
							value={offset}
							onChange={(value) => setAttributes({ offset: value ?? 0 })}
							min={0}
							max={MAX_OFFSET}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						<ToggleControl
							label={__("Exclude the current post", "wbg-blocks")}
							help={__(
								"On a single blog post, leave that post out of the slider.",
								"wbg-blocks",
							)}
							checked={excludeCurrent}
							onChange={(value) => setAttributes({ excludeCurrent: value })}
							__nextHasNoMarginBottom
						/>
					</VStack>
				</PanelBody>

				<PanelBody title={__("Filters", "wbg-blocks")}>
					<VStack spacing={4}>
						{taxonomies.map((taxonomy) => (
							<TermControl
								key={taxonomy.slug}
								taxonomy={taxonomy}
								value={taxQuery?.[taxonomy.slug] || EMPTY_ARRAY}
								onChange={(ids) => setTerms(taxonomy.slug, ids)}
							/>
						))}
						<p className="components-base-control__help">
							{taxonomies.length
								? __(
										"Leave a filter empty to include all. Posts must match every filter you fill in, and any one term within it.",
										"wbg-blocks",
									)
								: __("This post type has no categories or tags.", "wbg-blocks")}
						</p>
					</VStack>
				</PanelBody>

				<PanelBody title={__("Heading Settings", "wbg-blocks")}>
					<ToggleGroupControl
						label={__("Heading type", "wbg-blocks")}
						help={__(
							"2 Column places the heading and text side by side. They stack on mobile.",
							"wbg-blocks",
						)}
						value={headingType}
						onChange={(value) => setAttributes({ headingType: value })}
						isBlock
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					>
						<ToggleGroupControlOption
							value="1-col"
							label={__("1 Column", "wbg-blocks")}
						/>
						<ToggleGroupControlOption
							value="2-col"
							label={__("2 Column", "wbg-blocks")}
						/>
					</ToggleGroupControl>
				</PanelBody>

				<PanelBody title={__("Settings", "wbg-blocks")}>
					<ToggleGroupControl
						label={__("Autoplay", "wbg-blocks")}
						value={autoplay}
						onChange={(value) => setAttributes({ autoplay: value })}
						isBlock
						__nextHasNoMarginBottom
						__next40pxDefaultSize
					>
						<ToggleGroupControlOption
							value="autoplay"
							label={__("Autoplay", "wbg-blocks")}
						/>
						<ToggleGroupControlOption
							value="static"
							label={__("Static", "wbg-blocks")}
						/>
					</ToggleGroupControl>
				</PanelBody>
			</InspectorControls>

			<BlockControls group="block">
				{isEditingText ? (
					<AlignmentControl
						label={__("Align text", "wbg-blocks")}
						value={textAlign}
						onChange={(value) => setAttributes({ textAlign: value })}
					/>
				) : (
					<AlignmentControl
						label={__("Align heading", "wbg-blocks")}
						value={headingAlign}
						onChange={(value) => setAttributes({ headingAlign: value })}
					/>
				)}
				<ToolbarButton
					icon="admin-links"
					label={__("Button link", "wbg-blocks")}
					onClick={() => setIsEditingLink((open) => !open)}
					isActive={!!buttonLink || isEditingLink}
				/>
				{!!buttonLink && (
					<ToolbarButton
						icon="editor-unlink"
						label={__("Remove button link", "wbg-blocks")}
						onClick={unlink}
					/>
				)}
			</BlockControls>

			<div {...blockProps}>
				<div className="wbg-slider-block-blog__header">
					<div
						className={`wbg-slider-block-blog__row wbg-slider-block-blog__row--${headingType}`}
					>
						{"2-col" === headingType ? (
							<>
								<div className="wbg-slider-block-blog__col">{headingField}</div>
								<div className="wbg-slider-block-blog__col">{textField}</div>
							</>
						) : (
							<div className="wbg-slider-block-blog__col">
								{headingField}
								{textField}
							</div>
						)}
					</div>
				</div>

				<div className="wbg-slider-block-blog__viewport">
					<div className="wbg-slider-block-blog__track">
						<BlockContextProvider value={slideContext}>
							<SlideInnerBlocks />
						</BlockContextProvider>

						{postIds.slice(1).map((postId) => (
							<SlidePreview key={postId} postId={postId} />
						))}
					</div>
				</div>

				{isLoading && (
					<div className="wbg-slider-block-blog__editor-status">
						<Spinner />
					</div>
				)}

				{slideCount > 1 && (
					<div className="wbg-slider-block-blog__controls" aria-hidden="true">
						<div className="wbg-slider-block-blog__dots">
							{Array.from({ length: slideCount }, (_, i) => (
								<span
									key={i}
									className={`wbg-slider-block-blog__dot${0 === i ? " is-active" : ""}`}
								/>
							))}
						</div>

						{/* Look-only preview of the front end's Play/Pause button. */}
						{"autoplay" === autoplay && (
							<span className="wbg-slider-block-blog__toggle">
								<svg
									className="wbg-slider-block-blog__toggle-icon"
									viewBox="0 0 24 24"
									focusable="false"
								>
									<rect x="5" y="4" width="4" height="16" fill="currentColor" />
									<rect
										x="15"
										y="4"
										width="4"
										height="16"
										fill="currentColor"
									/>
								</svg>
								<span className="wbg-slider-block-blog__toggle-label">
									{__("Pause", "wbg-blocks")}
								</span>
							</span>
						)}
					</div>
				)}

				<div className="wbg-slider-block-blog__footer">
					<div className="wp-block-button wbg-slider-block-blog__button">
						<RichText
							ref={setPopoverAnchor}
							identifier="button-text"
							tagName="div"
							className="wp-block-button__link wp-element-button"
							value={buttonText}
							onChange={(value) => setAttributes({ "button-text": value })}
							placeholder={__("Button (optional)…", "wbg-blocks")}
							allowedFormats={["core/bold", "core/italic"]}
							withoutInteractiveFormatting
						/>
					</div>
				</div>
			</div>

			{isSelected && isEditingLink && (
				<Popover
					placement="bottom"
					anchor={popoverAnchor}
					onClose={() => setIsEditingLink(false)}
					focusOnMount="firstElement"
					shift
				>
					<LinkControl
						value={{ url: buttonLink, opensInNewTab, nofollow }}
						settings={LINK_SETTINGS}
						forceIsEditingLink={!buttonLink}
						onChange={({
							url = "",
							opensInNewTab: newTab = false,
							nofollow: newNofollow = false,
						}) =>
							setAttributes({
								"button-link": url ? prependHTTP(url) : "",
								"button-opens-in-new-tab": newTab,
								"button-nofollow": newNofollow,
							})
						}
						onRemove={unlink}
					/>
				</Popover>
			)}
		</>
	);
}
