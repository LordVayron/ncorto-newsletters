import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { getCoverCrop, getStories, wrapText } from "../lib/share-images.js";
import { SHORT_CODE_PATTERN, suggestShortCode } from "../lib/short-link-rules.js";

describe("share rules", () => {
	test("a short code is the title's first word, without emojis or filler", () => {
		assert.equal(suggestShortCode("🛑 Bittensor stops its chain, ⚖️ a judge halts an exchange"), "bittensor");
		for (const title of ["🎉", "A", "x".repeat(80)]) assert.match(suggestShortCode(title), SHORT_CODE_PATTERN, title);
	});

	test("a title's stories are split at its emojis", () => {
		assert.deepEqual(getStories("🔒 Code copied, 🏛️ CEOs testify, 🇰🇷 Korea gives AI away"), ["Code copied", "CEOs testify", "Korea gives AI away"]);
		assert.deepEqual(getStories("Just one, with a comma"), ["Just one, with a comma"]);
	});

	test("a picture fills its box from its middle", () => {
		assert.deepEqual(getCoverCrop({ width: 1600, height: 900 }, 1000, 1000), { sx: 350, sy: 0, sw: 900, sh: 900 });
		assert.deepEqual(getCoverCrop({ width: 800, height: 800 }, 1200, 600), { sx: 0, sy: 200, sw: 800, sh: 400 });
	});

	test("words wrap to the width, and a long one keeps its own line", () => {
		assert.deepEqual(wrapText("one two three", 7, (line) => line.length), ["one two", "three"]);
		assert.deepEqual(wrapText("extraordinarily so", 5, (line) => line.length), ["extraordinarily", "so"]);
	});
});
