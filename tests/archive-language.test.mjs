import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate } from "../lib/format.js";
import { LANGUAGES, getTexts } from "../lib/languages.js";
import { getShareLinks } from "../lib/social.js";

// An issue's page on the website, in its newsletter's language: its byline, date, share buttons and email field.
const sentAt = "2026-08-19T20:24:09Z";

test("an issue's date reads in the newsletter's language, English without one", () => {
	assert.equal(formatDate(sentAt), "Aug 19, 2026");
	assert.equal(formatDate(sentAt, "UTC", "es"), "19 ago 2026");
	assert.equal(formatDate(sentAt, "UTC", "fr"), "19 août 2026");
	assert.equal(formatDate(null, "UTC", "es"), null);
});

test("share buttons are labeled in the newsletter's language", () => {
	const url = "https://example.com/p/hello";
	assert.deepEqual(getShareLinks({ url, text: "Hello" }).map(({ label }) => label).slice(0, 2), ["Share on X", "Share on LinkedIn"]);
	const spanish = getShareLinks({ url, text: "Hola", shareOn: getTexts("es").shareOn });
	assert.deepEqual(spanish.map(({ label }) => label).slice(0, 2), ["Compartir en X", "Compartir en LinkedIn"]);
	assert.ok(spanish.every(({ href }) => href.startsWith("https://")));
});

test("every language words the website's byline, links and email field", () => {
	for (const { code } of LANGUAGES) {
		const texts = getTexts(code);
		assert.match(texts.byline, /\{name\}/, code);
		assert.match(texts.shareOn, /\{network\}/, code);
		assert.match(texts.emailPlaceholder, /^[^\s@]+@[^\s@]+\.[a-z]+$/, code);
		for (const key of ["keepReading", "allIssues"]) assert.ok(texts[key].trim(), `${code}.${key}`);
	}
	assert.equal(getTexts("es").byline.replace("{name}", "Ncorto Media"), "Por Ncorto Media");
	assert.equal(getTexts("es").emailPlaceholder, "tu@ejemplo.com");
	assert.equal(getTexts().emailPlaceholder, "you@example.com");
});
