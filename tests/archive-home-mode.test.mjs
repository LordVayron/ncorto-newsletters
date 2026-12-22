import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import FooterArchive from "../components/FooterArchive.jsx";
import { ModeForced } from "../components/ProviderTheme.jsx";

test("a page that forces its mode marks the document before the first paint, and the footer's switch hides on it", () => {
	const script = renderToStaticMarkup(createElement(ModeForced, { mode: "dark" }));
	assert.match(script, /root\.dataset\.forcedMode="dark"/);
	assert.match(script, /root\.classList\.add\("dark"\)/);

	const footer = renderToStaticMarkup(createElement(FooterArchive, { newsletter: { name: "Notes", slug: "notes", theme: { preset: "garden" } }, indexHref: "/" }));
	assert.match(footer, /aria-label="Appearance" class="[^"]*\[\[data-forced-mode\]_&amp;\]:hidden/);
});
