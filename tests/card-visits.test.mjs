import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CardVisits from "../components/CardVisits.jsx";
import { compareVisits, getPeriod, getPeriodPoints } from "../lib/overview-series.js";

const period = getPeriod(30);
const points = getPeriodPoints(period, { timeZone: "UTC", now: new Date("2026-11-02T15:00:00Z") });

function card(today, before) {
	const counts = { current: points.current.map((_, day) => (day === 29 ? today : 0)), previous: points.previous.map((_, day) => (day === 0 ? before : 0)) };
	return { counts, html: renderToStaticMarkup(createElement(CardVisits, { counts, points, period })) };
}

test("the website's visits card says how many, and how many more or fewer than the period before", () => {
	const up = card(1_250, 250);
	assert.deepEqual(compareVisits(up.counts), { total: 1_250, difference: 1_000 });
	assert.match(up.html, />1,250</);
	assert.match(up.html, /1,000 more<\/span> than the 30 days before/);
	assert.match(up.html, /aria-label="1,250 website visits"/);
	assert.doesNotMatch(up.html, /emails|bg-muted-foreground\/15/, "none of the emails chart's words, nor the period before's bars");

	assert.match(card(2, 5).html, /3 fewer<\/span> than the 30 days before/);
	const none = card(0, 0).html;
	assert.match(none, /Same as the 30 days before/);
	assert.match(none, /No visits in this period/);
});
