import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HOLD_SECONDS, fitCover, getSides, getStrips, getStripState, isAtRest } from "../lib/cover-strips.js";

test("two covers share a wide page, one fills a phone's", () => {
	assert.deepEqual(getSides(5, 1600), [[0, 2, 4], [1, 3]]);
	assert.deepEqual(getSides(5, 390), [[0, 1, 2, 3, 4]]);
	assert.deepEqual(getSides(1, 1600), [[0]]);
	const strips = getStrips(1600, 2);
	assert.equal(strips.filter((strip) => strip.side === 0).length, strips.length / 2);
	const last = strips.at(-1);
	assert.ok(last.left + last.width <= 1600);
	assert.ok(strips[0].opacity > 0.8 && strips[strips.length / 2].opacity < 0.05, "dim behind the name");
});

test("a cover fills its side at every point of the drift, whatever its shape", () => {
	const frame = { width: 800, height: 900 };
	for (const image of [{ width: 1200, height: 675 }, { width: 600, height: 1200 }, { width: 3000, height: 500 }]) {
		const cover = fitCover(image, frame);
		assert.ok(cover.left <= 0 && cover.left + cover.width >= frame.width, "across");
		for (const strip of getStrips(1600, 2)) {
			for (let seconds = 3; seconds < 30; seconds += 0.5) {
				const { drift } = getStripState(strip, seconds);
				assert.ok(cover.top + drift <= 0 && cover.top + cover.height + drift >= frame.height, "from top to bottom");
			}
		}
	}
});

test("strips come in, then change covers from the first to the last", () => {
	const strips = getStrips(1600, 2);
	const first = strips[0];
	const last = strips.at(-1);
	assert.equal(getStripState(first, 0).opacity, 0);
	assert.ok(Math.abs(getStripState(first, 0).enter) > 0);
	assert.equal(Math.abs(getStripState(first, 3).enter), 0);
	assert.equal(getStripState(first, 3).swap, 0);

	const changing = HOLD_SECONDS - 0.2;
	assert.ok(getStripState(first, changing).swap > 0);
	assert.equal(getStripState(last, changing).swap, 0);
	assert.equal(getStripState(first, HOLD_SECONDS + 0.1).step, 1);
	assert.equal(getStripState(first, HOLD_SECONDS + 0.1).swap, 0, "the new cover takes over where the change left it");

	for (let seconds = 0; seconds < 60; seconds += 0.05) {
		if (!isAtRest(seconds)) continue;
		for (const strip of strips) {
			const state = getStripState(strip, seconds);
			assert.ok(state.swap === 0 && state.enter === 0, `nothing slides at ${seconds}`);
		}
	}
});

test("readers who asked for less motion get the strips at rest", () => {
	for (const strip of getStrips(1600, 2)) {
		const state = getStripState(strip, null);
		assert.deepEqual([state.opacity, state.enter, state.step, state.swap], [strip.opacity, 0, 0, 0]);
	}
});

test("the page carries its six latest covers, each once, resized when it can", async () => {
	const { default: BackgroundCovers } = await import("../components/BackgroundCovers.jsx");
	const blob = (name) => `https://abc123.public.blob.vercel-storage.com/${name}.jpg`;
	const render = (covers) => renderToStaticMarkup(createElement(BackgroundCovers, { covers }));
	const html = render([blob("a"), null, blob("a"), "https://images.example.com/b.png", ..."cdefgh".split("").map(blob)]);
	assert.equal(html.match(/<img/g).length, 6);
	assert.match(html, /srcSet="[^"]*w=1200[^"]* 1200w"/i);
	assert.match(html, /<img src="https:\/\/images\.example\.com\/b\.png" sizes/, "another host's loads as it is");
	assert.equal(render([null, ""]), "");
});
