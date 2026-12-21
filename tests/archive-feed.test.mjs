import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFeed } from "../lib/archive-feed.js";
import { getHomeSeo, getIssueSeo } from "../lib/archive-seo.js";

const appUrl = "https://app.test";
const newsletter = { name: "Weekly & co", slug: "weekly", archiveHost: "news.example.com", description: "News <fast>", language: "es" };
const issue = {
	_id: "65f000000000000000000001",
	subject: 'Up & "down" <b>\u0000\uD800🚀',
	previewText: "a ]]> b",
	archiveSlug: "up-down",
	sentAt: new Date("2026-01-05T15:00:00Z"),
	thumbnailUrl: "https://cdn.example.com/a.png?x=1&y=2",
};

test("the feed lists each issue with its page, date, description and picture", () => {
	const xml = buildFeed(newsletter, [issue], appUrl);
	assert.match(xml, /<link>https:\/\/news\.example\.com\/<\/link>/);
	assert.match(xml, /<atom:link href="https:\/\/news\.example\.com\/rss\.xml" rel="self"/);
	assert.match(xml, /<language>es<\/language>/);
	assert.match(xml, /<link>https:\/\/news\.example\.com\/p\/up-down<\/link>/);
	assert.match(xml, /<guid isPermaLink="false">65f000000000000000000001<\/guid>/);
	assert.match(xml, /<pubDate>Mon, 05 Jan 2026 15:00:00 GMT<\/pubDate>/);
	assert.match(xml, /<media:content url="https:\/\/cdn\.example\.com\/a\.png\?x=1&amp;y=2" medium="image"\/>/);
});

test("the feed escapes what people write and drops the characters XML refuses", () => {
	const xml = buildFeed(newsletter, [issue], appUrl);
	assert.ok(xml.includes("<title>Weekly &amp; co</title>"));
	assert.ok(xml.includes("<title>Up &amp; &quot;down&quot; &lt;b&gt;🚀</title>"));
	assert.ok(xml.includes("<description>a ]]&gt; b</description>"));
	assert.ok(xml.includes("<description>News &lt;fast&gt;</description>"));
});

test("an issue without a picture gets its card, and a feed without a description its name", () => {
	const xml = buildFeed({ ...newsletter, description: "" }, [{ ...issue, thumbnailUrl: undefined, previewText: "" }], appUrl);
	assert.match(xml, /<media:content url="https:\/\/app\.test\/archive\/weekly\/og\?p=up-down/);
	assert.equal(xml.match(/<description>/g).length, 1);
	assert.ok(xml.includes("<description>Weekly &amp; co</description>"));
});

test("the website's pages point feed readers at the feed", () => {
	for (const { metadata } of [getHomeSeo(newsletter, appUrl), getIssueSeo(newsletter, issue, appUrl)]) {
		assert.deepEqual(metadata.alternates.types["application/rss+xml"], [{ url: "https://news.example.com/rss.xml", title: "Weekly & co" }]);
	}
});
