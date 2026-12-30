import { getIssueSlug } from "./issue-slug.js";

export const SHORT_CODE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
// Each change keeps the code before it, whose links are already out.
export const MAX_SHORT_CODES = 10;

// The first word of the title's address: /s/bittensor.
export function suggestShortCode(title) {
	const words = getIssueSlug(title).split("-");
	const first = words.find((word) => word.length > 2) ?? words[0];
	return first.slice(0, 40);
}
