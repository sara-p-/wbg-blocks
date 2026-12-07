import { registerBlockType } from "@wordpress/blocks";
import { video } from "@wordpress/icons";

import "./style.scss";

import Edit from "./edit";
import metadata from "./block.json";

registerBlockType(metadata.name, {
	icon: video,
	edit: Edit,
	save: () => null,
});
