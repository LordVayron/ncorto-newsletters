import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CardIssue from "../components/CardIssue.jsx";

test("an issue's card on the website has its date, never how many people read it", () => {
	const issue = { _id: "1", subject: "Club news", archiveSlug: "club-news", sentAt: new Date("2026-11-02T10:00:00Z"), thumbnailUrl: "https://cdn.example.com/a.png", webViews: 4321 };
	const html = renderToStaticMarkup(createElement(CardIssue, { issue, newsletter: { name: "Notes", slug: "notes" }, href: "/p/club-news" }));
	assert.match(html, /Club news/);
	assert.match(html, /2026/);
	assert.doesNotMatch(html, /4,?321|4\.3K/);
});
