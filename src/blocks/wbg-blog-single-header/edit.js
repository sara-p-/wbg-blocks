/**
 * Blog - Single Header: editor view.
 *
 * The header for a single post. It reads the current post from block
 * context (postId/postType), so it shows the real post when you edit a post
 * or preview the template with a post. In the Single Post template itself
 * there's no post yet, so placeholders show the layout instead.
 *
 * Settings
 * - Show or hide the date, category, author, read time and excerpt
 *   (`showDate`, `showCategory`, `showAuthor`, `showReadTime`,
 *   `showExcerpt`). The title always shows.
 * - Top/bottom padding and background color use WP's native block supports
 *   (see block.json), so their controls sit in the Styles tab and WP adds
 *   the classes/styles itself.
 *
 * Alignment is turned off; the block is always .alignfull.
 *
 * Markup
 * - .wbg-blog-single-header.alignfull: background, top/bottom padding,
 *   WP root padding left and right.
 *   Gets .has-image when the post has a featured image.
 *   - __wrapper: WP wide width.
 *     2 columns with a featured image, 1 without.
 *     - __content: __title, __meta (date, category, author, read time,
 *       stacked), __excerpt.
 *     - __media: the featured image, square, max 537px wide.
 */
import { __, _n, sprintf } from "@wordpress/i18n";
import { useBlockProps, InspectorControls } from "@wordpress/block-editor";
import { PanelBody, ToggleControl } from "@wordpress/components";
import { useSelect } from "@wordpress/data";
import { store as coreStore } from "@wordpress/core-data";
import { dateI18n, getSettings } from "@wordpress/date";
import { decodeEntities } from "@wordpress/html-entities";

// Must match the default in render.php.
const WORDS_PER_MINUTE = 200;

const EXCERPT_LENGTH = 55; // WP's default excerpt length, in words.

const TOGGLES = [
	{ attribute: "showDate", label: __("Date", "wbg-blocks") },
	{ attribute: "showCategory", label: __("Category", "wbg-blocks") },
	{ attribute: "showAuthor", label: __("Author", "wbg-blocks") },
	{ attribute: "showReadTime", label: __("Read time", "wbg-blocks") },
	{ attribute: "showExcerpt", label: __("Excerpt", "wbg-blocks") },
];

/* ---------------------------------------------------------------------- */
/* Helpers                                                                */
/* ---------------------------------------------------------------------- */

/**
 * Plain text from post HTML.
 *
 * @param {string} html HTML.
 * @return {string} Text.
 */
const toText = (html = "") =>
	decodeEntities(String(html).replace(/<[^>]+>/g, " "))
		.replace(/\s+/g, " ")
		.trim();

/**
 * The post content as a string. An edited record's content can be a string,
 * a { raw } object or a function that serializes the edited blocks.
 *
 * @param {Object} record Edited post record.
 * @return {string} Content HTML.
 */
const getContent = (record) => {
	const { content } = record || {};
	if ("function" === typeof content) {
		return content(record) || "";
	}
	if (content && "object" === typeof content) {
		return content.raw || content.rendered || "";
	}
	return content || "";
};

/**
 * Text title from a string or a { raw, rendered } object.
 *
 * @param {string|Object} value Field value.
 * @return {string} Text.
 */
const getField = (value) => {
	if (value && "object" === typeof value) {
		return toText(value.raw || value.rendered || "");
	}
	return toText(value || "");
};

export default function Edit({ attributes, setAttributes, context }) {
	const { showDate, showCategory, showAuthor, showReadTime, showExcerpt } =
		attributes;
	const { postId, postType = "post" } = context;

	/* ------------------------------------------------------------------ */
	/* Post data                                                          */
	/* ------------------------------------------------------------------ */

	const { post, image, author, categories } = useSelect(
		(select) => {
			if (!postId) {
				return {};
			}

			const store = select(coreStore);
			const record = store.getEditedEntityRecord("postType", postType, postId);

			if (!record) {
				return {};
			}

			const mediaId = record.featured_media;
			const authorId = record.author;
			const categoryIds = Array.isArray(record.categories)
				? record.categories
				: [];

			return {
				post: record,
				image: mediaId ? store.getMedia(mediaId) : null,
				author: authorId ? store.getUser(authorId) : null,
				categories: categoryIds.length
					? store.getEntityRecords("taxonomy", "category", {
							include: categoryIds,
							per_page: categoryIds.length,
						})
					: [],
			};
		},
		[postId, postType],
	);

	const hasPost = !!post;
	const content = getContent(post);
	const words = toText(content).split(" ").filter(Boolean).length;
	const minutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));

	let excerpt = getField(post?.excerpt);
	if (!excerpt && content) {
		const contentWords = toText(content).split(" ");
		excerpt = contentWords.slice(0, EXCERPT_LENGTH).join(" ");
		if (contentWords.length > EXCERPT_LENGTH) {
			excerpt += " […]";
		}
	}

	const imageUrl =
		image?.media_details?.sizes?.large?.source_url || image?.source_url || "";

	// In the template (no post), show the image placeholder so the 2-column
	// layout is visible. With a real post, only when it has a featured image.
	const hasImage = hasPost ? !!post.featured_media : true;

	const title = hasPost ? getField(post.title) : "";
	const date = hasPost
		? dateI18n(getSettings().formats.date, post.date)
		: __("Post date", "wbg-blocks");
	const authorName = hasPost ? author?.name || "" : __("Author", "wbg-blocks");
	const categoryNames = hasPost
		? (categories || []).map((term) => decodeEntities(term.name))
		: [__("Category", "wbg-blocks")];
	const readTime = hasPost
		? sprintf(
				/* translators: %s: number of minutes. */
				_n("%s min read", "%s min read", minutes, "wbg-blocks"),
				minutes,
			)
		: __("X min read", "wbg-blocks");

	const metaItems = [
		showDate && date && { key: "date", text: date },
		showCategory &&
			categoryNames.length > 0 && {
				key: "category",
				text: categoryNames.join(", "),
			},
		showAuthor && authorName && { key: "author", text: authorName },
		showReadTime && { key: "read-time", text: readTime },
	].filter(Boolean);

	/* ------------------------------------------------------------------ */
	/* Markup                                                             */
	/* ------------------------------------------------------------------ */

	const blockProps = useBlockProps({
		className: `wbg-blog-single-header alignfull${hasImage ? " has-image" : ""}`,
	});

	return (
		<>
			<InspectorControls>
				<PanelBody title={__("Content", "wbg-blocks")}>
					{TOGGLES.map((toggle) => (
						<ToggleControl
							key={toggle.attribute}
							label={toggle.label}
							checked={!!attributes[toggle.attribute]}
							onChange={(value) => setAttributes({ [toggle.attribute]: value })}
							__nextHasNoMarginBottom
						/>
					))}
				</PanelBody>
			</InspectorControls>

			<div {...blockProps}>
				<div className="wbg-blog-single-header__wrapper">
					<div className="wbg-blog-single-header__content">
						<h1 className="wbg-blog-single-header__title">
							{title || __("Post title", "wbg-blocks")}
						</h1>

						{metaItems.length > 0 && (
							<ul className="wbg-blog-single-header__meta">
								{metaItems.map((item) => (
									<li
										key={item.key}
										className={`wbg-blog-single-header__meta-item wbg-blog-single-header__meta-item--${item.key}`}
									>
										{item.text}
									</li>
								))}
							</ul>
						)}

						{showExcerpt && (hasPost ? excerpt : true) && (
							<p className="wbg-blog-single-header__excerpt">
								{hasPost
									? excerpt
									: __("The post excerpt shows here.", "wbg-blocks")}
							</p>
						)}
					</div>

					{hasImage && (
						<div className="wbg-blog-single-header__media">
							{imageUrl ? (
								<img
									className="wbg-blog-single-header__img"
									src={imageUrl}
									alt={image?.alt_text || ""}
								/>
							) : (
								<div className="wbg-blog-single-header__img is-placeholder" />
							)}
						</div>
					)}
				</div>
			</div>
		</>
	);
}
