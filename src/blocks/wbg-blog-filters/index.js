import { registerBlockType } from "@wordpress/blocks";
import { filter } from "@wordpress/icons";

import "./style.scss";

import Edit from "./edit";
import metadata from "./block.json";

registerBlockType(metadata.name, {
	icon: filter,
	edit: Edit,
	save: () => null,
});
