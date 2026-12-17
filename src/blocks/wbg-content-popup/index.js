import { registerBlockType } from "@wordpress/blocks";
import { reusableBlock } from "@wordpress/icons";
import { InnerBlocks } from "@wordpress/block-editor";

import "./style.scss";

import Edit from "./edit";
import metadata from "./block.json";

registerBlockType(metadata.name, {
	icon: reusableBlock,
	edit: Edit,
	save: () => <InnerBlocks.Content />,
});
