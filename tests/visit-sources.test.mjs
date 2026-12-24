import assert from "node:assert/strict";
import { test } from "node:test";
import { renderEmail } from "../lib/render-email.js";
import { getVisitSource } from "../lib/visit-sources.js";

const HOST = "news.example.com";
const sourceOf = (referrer, search = "") => getVisitSource({ referrer, search, host: HOST });

test("a visit's source is the kind of website, or app, its reader came from", () => {
	for (const [referrer, source] of [
		["https://www.google.com/", "google"],
		["https://www.google.com.mx/", "google"],
		["https://www.google.es/", "google"],
		["android-app://com.google.android.googlequicksearchbox/", "google"],
		["https://www.bing.com/", "bing"],
		["https://duckduckgo.com/", "search"],
		["https://search.yahoo.com/", "search"],
		["https://chatgpt.com/", "ai"],
		["https://gemini.google.com/", "ai"],
		["https://t.co/", "social"],
		["https://l.instagram.com/", "social"],
		["https://mail.google.com/", "email"],
		["https://mail.yahoo.com/", "email"],
		["android-app://com.google.android.gm/", "email"],
		["https://docs.google.com/", "other"],
		["https://google.com.evil.test/", "other"],
		["https://notx.com/", "other"],
		["", "direct"],
		["not a url", "direct"],
	]) {
		assert.equal(sourceOf(referrer), source, referrer);
	}
});

test("a link's tags say it when the referrer doesn't, and a page of the same website never does", () => {
	assert.equal(sourceOf("", "?utm_source=notes&utm_medium=email"), "email");
	assert.equal(sourceOf("https://webmail.example.org/", "?utm_medium=email"), "email");
	assert.equal(sourceOf("https://t.co/", "?utm_medium=email"), "social", "an email's link shared on X");
	assert.equal(sourceOf("", "?utm_source=instagram"), "social");
	assert.equal(sourceOf("", "?utm_source=chatgpt.com"), "ai");
	assert.equal(sourceOf("", "?utm_source=a-friend"), "direct");
	assert.equal(sourceOf(`https://${HOST}/`), null);
});

test("a sent email's link to read online says it's the email's, and a preview's stays as it is", () => {
	const email = { markdown: "Hello", subject: "Hi", newsletter: { name: "Notes" }, webUrl: `https://${HOST}/p/hi` };
	const utm = { source: "notes", campaign: "hi" };
	const tagged = `href="https://${HOST}/p/hi?utm_source=notes&amp;utm_medium=email&amp;utm_campaign=hi"`;
	assert.ok(renderEmail({ ...email, utm }).html.includes(tagged));
	assert.ok(renderEmail({ ...email, format: "html", html: "<p>Hello</p>", utm }).html.includes(tagged));
	assert.ok(renderEmail(email).html.includes(`href="https://${HOST}/p/hi"`));
});
