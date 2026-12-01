/**
 * Content Divider: editor view.
 *
 * A single full-width 5px div. The background color comes from the native
 * color support, which useBlockProps() applies to the wrapper automatically.
 */
import { useBlockProps } from "@wordpress/block-editor";

export default function Edit() {
	const blockProps = useBlockProps({
		className: ["wbg-layout-divider", "alignfull"].join(" "),
	});

	return <div {...blockProps} />;
}
