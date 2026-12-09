/**
 * Slide - Block - Blog: editor view.
 *
 * The content comes from the blog post that the parent Slider - Block - Blog
 * passes in through block context (postId), so nothing is edited inline and
 * the block has no attributes or sidebar controls. The editor shows
 * render.php's output through ServerSideRender, with the post sent as
 * `post_id` (WP turns that into the same postId context). This keeps the
 * preview identical to the front end (same date format, excerpt, featured
 * image and ACF overlay) without needing the ACF field exposed in the
 * REST API.
 */
import { __ } from "@wordpress/i18n";
import { useMemo } from "@wordpress/element";
import { useBlockProps } from "@wordpress/block-editor";
import { Placeholder, Spinner } from "@wordpress/components";
import ServerSideRender from "@wordpress/server-side-render";

const BLOCK_NAME = "wbg-blocks/wbg-slide-block-blog";

function EmptyState() {
	return (
		<Placeholder
			icon="menu"
			label={__("Slide - Block - Blog", "wbg-blocks")}
			instructions={__("No posts match the slider's settings.", "wbg-blocks")}
		/>
	);
}

function LoadingState() {
	return (
		<Placeholder icon="menu" label={__("Slide - Block - Blog", "wbg-blocks")}>
			<Spinner />
		</Placeholder>
	);
}

export default function Edit({ attributes, context }) {
	const { postId } = context;

	// Tells ServerSideRender which post to render.
	const urlQueryArgs = useMemo(() => ({ post_id: postId }), [postId]);

	/* ------------------------------------------------------------------ */
	/* Markup                                                             */
	/* ------------------------------------------------------------------ */

	// render.php outputs the full .wbg-slide-block-blog wrapper itself, so
	// this editor wrapper only carries the editor's own block props.
	const blockProps = useBlockProps({
		className: "wbg-slide-block-blog-editor",
	});

	return (
		<div {...blockProps}>
			{postId ? (
				<ServerSideRender
					block={BLOCK_NAME}
					attributes={attributes}
					urlQueryArgs={urlQueryArgs}
					EmptyResponsePlaceholder={EmptyState}
					LoadingResponsePlaceholder={LoadingState}
				/>
			) : (
				<EmptyState />
			)}
		</div>
	);
}
