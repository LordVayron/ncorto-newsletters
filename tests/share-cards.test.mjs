import assert from "node:assert/strict";
import { after, afterEach, before, describe, test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { getArticleSeo, getArticlesSeo, getHomeSeo, getIssueSeo } from "../lib/archive-seo.js";
import { activate, anonymous, as, callApi, catchRedirect, form, signIn, startTestApp } from "./helpers/app.mjs";
import { remoteImages, requested } from "./stubs/remote-image.mjs";

const APP = "https://app.test";
const newsletter = { name: "Cards", slug: "cards", description: "A line.", searchDescription: "A longer line for search.", imageUrl: "https://cdn.example.com/logo.png" };
const article = {
	slug: "scans",
	title: "Hospitals read scans with AI",
	summary: "Results in hours.",
	imageUrl: "https://cdn.example.com/scan.webp",
	publishedAt: new Date("2026-01-05T10:00:00Z"),
};

test("search engines and link previews get the search description, else the description", () => {
	const home = getHomeSeo(newsletter, APP);
	assert.equal(home.metadata.description, "A longer line for search.");
	assert.equal(home.metadata.openGraph.description, "A longer line for search.");
	assert.equal(getArticlesSeo(newsletter, [article], APP).metadata.description, "A longer line for search.");
	assert.equal(getIssueSeo(newsletter, { subject: "One", archiveSlug: "one", sentAt: new Date() }, APP).metadata.description, "A longer line for search.");
	assert.equal(getHomeSeo({ ...newsletter, searchDescription: "" }, APP).metadata.description, "A line.");
});

test("an article shares its drawn card, new once it's edited, and search engines get its picture", () => {
	const { metadata, jsonLd } = getArticleSeo(newsletter, article, APP);
	assert.deepEqual(metadata.openGraph.images, [{ url: `${APP}/archive/cards/og?a=scans`, width: 1200, height: 630, alt: article.title }]);
	assert.deepEqual(metadata.twitter.images, metadata.openGraph.images);
	assert.deepEqual(jsonLd.image, [article.imageUrl]);
	const edited = getArticleSeo(newsletter, { ...article, editedAt: new Date("2026-01-06T10:00:00Z") }, APP);
	assert.match(edited.metadata.openGraph.images[0].url, /og\?a=scans&v=\w+$/);
});

test("the home page's card changes with its words", () => {
	const card = (changes) => getHomeSeo({ ...newsletter, ...changes }, APP).metadata.openGraph.images[0].url;
	assert.equal(card(), card({ searchDescription: "Another." }));
	assert.notEqual(card(), card({ description: "Another line." }));
	assert.notEqual(card(), card({ name: "Decks" }));
});

test("the page of articles' card changes with its newest article", () => {
	const card = (articles) => getArticlesSeo(newsletter, articles, APP).metadata.openGraph.images[0].url;
	assert.match(card([article]), /og\?l=articles&v=\w+$/);
	assert.notEqual(card([article]), card([{ ...article, publishedAt: new Date("2026-01-07T10:00:00Z") }, article]));
	assert.match(card([]), /\/archive\/cards\/og\?v=\w+$/);
});

describe("the drawn cards", () => {
	let app;
	let m;
	let owner;
	const COMPLETE = {
		title: article.title,
		summary: "Results in hours.",
		topic: "Health",
		body: "The first results are in.",
		imageUrl: article.imageUrl,
		sources: [{ name: "Example Hospital", url: "https://example.com/scans" }],
		verdict: { value: "positive", audience: "for patients", reason: "Results come back the same day." },
	};

	before(async () => {
		app = await startTestApp();
		m = {
			newsletters: await import("@/app/(app)/newsletters/actions"),
			apiKeys: await import("@/app/(app)/api-keys/actions"),
			articlePage: (await import("@/app/archive/[slug]/articles/[article]/page")).default,
			og: await import("@/app/archive/[slug]/og/route"),
		};
		owner = await signIn("owner@cards.dev");
		await activate(owner);
		const fields = { name: "Cards", slug: "cards", description: "A line.", postalAddress: "1 Main St, Paris", archiveEnabled: "on" };
		owner.newsletterId = (await as(owner, () => catchRedirect(m.newsletters.saveNewsletter(null, form(fields))))).split("/").at(-1);
		owner.key = (await as(owner, () => m.apiKeys.createApiKey(null, form({ name: "Agent", level: "full" })))).key;
		const Campaign = (await import("../models/Campaign.js")).default;
		await Campaign.create({
			accountId: owner.accountId,
			newsletterId: owner.newsletterId,
			subject: "One",
			archiveSlug: "one",
			status: "sent",
			startedAt: new Date(),
			sentAt: new Date(),
			thumbnailUrl: "https://cdn.example.com/cover.webp",
		});
	});
	after(() => app?.stop());
	afterEach(() => {
		remoteImages.clear();
		requested.length = 0;
	});

	const picture = (color) => sharp({ create: { width: 900, height: 700, channels: 3, background: color } }).webp().toBuffer();
	const openCard = (query = "") =>
		anonymous(() => m.og.GET(new Request(`https://app.test/archive/cards/og${query}`), { params: Promise.resolve({ slug: "cards" }) }));

	async function assertCard(response) {
		assert.equal(response.status, 200);
		assert.equal(response.headers.get("content-type"), "image/jpeg");
		const bytes = Buffer.from(await response.arrayBuffer());
		const { width, height, format } = await sharp(bytes).metadata();
		assert.deepEqual([width, height, format], [1200, 630, "jpeg"]);
		assert.ok(bytes.length < 600_000, "small enough for WhatsApp");
		return bytes;
	}

	test("the home page's, over the covers", async () => {
		remoteImages.set("https://cdn.example.com/cover.webp", await picture("#ffffff"));
		await assertCard(await openCard());
		assert.ok(requested.includes("https://cdn.example.com/cover.webp"), "through the guarded download");
	});

	test("the page of articles has none without articles, and a draft has no card", async () => {
		assert.equal((await openCard("?l=articles")).status, 404);
		const { body } = await callApi("POST", "/api/v1/articles", { key: owner.key, body: COMPLETE });
		assert.equal((await openCard(`?a=${body.slug ?? "hospitals-read-scans-with-ai"}`)).status, 404);
		const published = await callApi("POST", `/api/v1/articles/${body.id}/publish`, { key: owner.key });
		assert.equal(published.status, 200, JSON.stringify(published.body));
	});

	test("an article's, without its picture when it can't be downloaded, then over it", async () => {
		const query = "?a=hospitals-read-scans-with-ai";
		const plain = await assertCard(await openCard(query));
		remoteImages.set(article.imageUrl, await picture("#ff0000"));
		const pictured = await assertCard(await openCard(query));
		assert.notDeepEqual(plain, pictured);
		await assertCard(await openCard("?l=articles"));
	});

	test("an article's page has buttons to share it and copy its link", async () => {
		const params = Promise.resolve({ slug: "cards", article: "hospitals-read-scans-with-ai" });
		const html = renderToStaticMarkup(await anonymous(() => m.articlePage({ params })));
		for (const label of ["Share on X", "Share on LinkedIn", "Share on Facebook", "Share on WhatsApp", "Copy link"]) {
			assert.ok(html.includes(`aria-label="${label}"`), label);
		}
	});

	test("what isn't there answers 404", async () => {
		for (const query of ["?a=nope", "?a[$ne]=x&a=", "?p=nope", "?p="]) assert.equal((await openCard(query)).status, 404, query);
	});

	test("the search description is saved, read back and kept short", async () => {
		const path = `/api/v1/newsletters/${owner.newsletterId}`;
		const saved = await callApi("PATCH", path, { key: owner.key, body: { searchDescription: "For search." } });
		assert.equal(saved.body.searchDescription, "For search.", JSON.stringify(saved.body));
		assert.equal(saved.body.description, "A line.");
		const refused = await callApi("PATCH", path, { key: owner.key, body: { searchDescription: "a".repeat(201) } });
		assert.ok(refused.status >= 400);
	});
});
