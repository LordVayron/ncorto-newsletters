import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createArticleToken, readArticleToken } from "../lib/article-preview.js";
import { INDEXED_WEBSITE } from "../lib/archive-seo.js";
import { getMissingFields, getReadingMinutes } from "../lib/article-rules.js";
import { activate, addSentIssue, anonymous, as, callApi, catchNotFound, catchRedirect, form, platformEmails, signIn, startTestApp } from "./helpers/app.mjs";

// Articles on a newsletter's website (lib/actions/articles.js): drafts are read at a signed link, and only published
// ones are on the site, its menu and its sitemap.
const HOST = "www.articles-news.dev";
const COMPLETE = {
	title: "Hospitals read scans with AI",
	summary: "Results in hours.",
	topic: "Health",
	body: "The first results are in.\n\n## Why it matters\n\n> People wait less.\n\n[The study](https://example.com/study)",
	sources: [{ name: "Example Hospital", url: "https://example.com/scans" }],
	verdict: { value: "positive", audience: "for patients", reason: "Results come back the same day." },
};
let app;
let m;
let owner;
let stranger;

async function customer(email, slug) {
	const user = await signIn(email);
	await activate(user);
	const fields = { name: `${slug} news`, slug, postalAddress: "1 Main St, Paris", archiveEnabled: "on" };
	user.newsletterId = (await as(user, () => catchRedirect(m.newsletters.saveNewsletter(null, form(fields))))).split("/").at(-1);
	user.slug = slug;
	user.key = await createKey(user);
	return user;
}

const createKey = async (user) => (await as(user, () => m.apiKeys.createApiKey(null, form({ name: "Agent", level: "full" })))).key;

async function api(user, method, path, body) {
	const response = await callApi(method, `/api/v1/articles${path}`, { key: user.key, body });
	if (response.status < 300) {
		const { action } = m.rest.matchRoute(method, ["articles", ...new URL(path, "http://x").pathname.split("/").filter(Boolean)]);
		const checked = action.output.safeParse(response.body);
		assert.ok(checked.success, checked.error?.message);
	}
	return response;
}

async function create(user = owner, fields = COMPLETE) {
	const { status, body } = await api(user, "POST", "", fields);
	assert.equal(status, 201, JSON.stringify(body));
	return body;
}

async function publish(user = owner, fields = COMPLETE) {
	const { status, body } = await api(user, "POST", `/${(await create(user, fields)).id}/publish`);
	assert.equal(status, 200, JSON.stringify(body));
	return body;
}

const open = (Page, params) => anonymous(() => Page({ params: Promise.resolve({ slug: owner.slug, ...params }) }));
const openArticle = (article) => open(m.articlePage, { article });
const openDraft = (token, slug = owner.slug) => open(m.draftPage, { slug, token });
const tokenOf = ({ previewUrl }) => previewUrl.split("/").at(-1);
const html = (element) => renderToStaticMarkup(element);
const sitemap = async () => (await anonymous(() => m.sitemap.GET(new Request("http://localhost:3000"), { params: Promise.resolve({ slug: owner.slug }) }))).text();
const visit = (path) => m.proxy(new m.NextRequest(`https://${HOST}${path}`, { headers: { host: HOST } }));

before(async () => {
	app = await startTestApp({ OPENAI_API_KEY: "", OPENAI_MODERATION_API_KEY: "" });
	m = {
		newsletters: await import("../app/(app)/newsletters/actions.js"),
		team: await import("../app/(app)/newsletters/team/actions.js"),
		join: await import("../app/join/actions.js"),
		apiKeys: await import("../app/(app)/api-keys/actions.js"),
		dashboard: await import("../app/(app)/articles/actions.js"),
		dashboardPage: (await import("../app/(app)/articles/page.js")).default,
		listPage: (await import("../app/archive/[slug]/articles/page.js")).default,
		articlePage: (await import("../app/archive/[slug]/articles/[article]/page.js")).default,
		articleMeta: (await import("../app/archive/[slug]/articles/[article]/page.js")).generateMetadata,
		draftPage: (await import("../app/archive/[slug]/articles/draft/[token]/page.js")).default,
		draftMeta: (await import("../app/archive/[slug]/articles/draft/[token]/page.js")).metadata,
		sitemap: await import("../app/archive/[slug]/sitemap/route.js"),
		rest: await import("../lib/api/rest.js"),
		hosts: await import("../lib/archive-hosts.js"),
		proxy: (await import("../proxy.js")).proxy,
		NextRequest: (await import("next/server")).NextRequest,
		Campaign: (await import("../models/Campaign.js")).default,
		Newsletter: (await import("../models/Newsletter.js")).default,
	};
	owner = await customer("owner@example.com", "articles-news");
	stranger = await customer("stranger@example.com", "other-news");
	await addSentIssue(owner);
	// Enough readers and issues for search engines to index its website, so its sitemap lists pages.
	const issue = { accountId: owner.accountId, newsletterId: owner.newsletterId, status: "sent", sentAt: new Date(), "stats.sent": INDEXED_WEBSITE.readers };
	for (let count = 0; count < INDEXED_WEBSITE.issues; count += 1) await m.Campaign.create({ ...issue, subject: `Issue ${count}`, archiveSlug: `issue-${count}` });
});

after(() => app?.stop());

describe("rules", () => {
	test("reading time counts words, not links' addresses, and is a minute at least", () => {
		assert.equal(getReadingMinutes(""), 1);
		assert.equal(getReadingMinutes("palabra ".repeat(660)), 3);
		assert.equal(getReadingMinutes("[a](https://example.com/a-b-c-d) ".repeat(440)), 2);
	});

	test("what a draft still needs", () => {
		assert.deepEqual(getMissingFields({ title: "One", summary: " " }), ["summary", "topic", "body", "sources"]);
	});

	test("a draft's token opens that draft only", () => {
		const id = "6650f1c2e9b1d4a012345678";
		const token = createArticleToken(id);
		assert.equal(readArticleToken(token), id);
		for (const forged of [token.replace("6650", "6651"), `${token.slice(0, -1)}${token.endsWith("A") ? "B" : "A"}`, id, "", undefined]) {
			assert.equal(readArticleToken(forged), null, String(forged));
		}
	});
});

describe("before the first one is published", () => {
	test("without an issue, the website isn't online yet and neither are articles", async () => {
		const { id } = await create(stranger);
		const refused = await api(stranger, "POST", `/${id}/publish`);
		assert.equal(refused.status, 409);
		assert.match(refused.body.error.message, /first issue/);
		await api(stranger, "DELETE", `/${id}`);
	});

	test("the page of articles leads home, and a draft is only at its link", async () => {
		const draft = await create();
		assert.equal(draft.status, "draft");
		assert.equal(draft.url, null);
		assert.deepEqual(draft.missing, []);
		const home = m.hosts.getArchiveUrls(await m.Newsletter.findOne({ accountId: owner.accountId, _id: owner.newsletterId }).lean()).index;
		assert.equal(await catchRedirect(open(m.listPage, {})), home);
		assert.match(await catchRedirect(openArticle(draft.slug)), /\/articles$/);
		assert.doesNotMatch(await sitemap(), /\/articles[/<]/);

		const markup = html(await openDraft(tokenOf(draft)));
		assert.match(markup, /Hospitals read scans with AI/);
		assert.equal(m.draftMeta.robots.index, false);
		assert.equal(await catchNotFound(openDraft("nope")), true);
		assert.equal(await catchNotFound(openDraft(tokenOf(draft), stranger.slug)), true, "another newsletter's website");
	});

	test("it's published with everything it needs, and not before", async () => {
		const { id, missing } = await create(owner, { title: "Just a title" });
		assert.deepEqual(missing, ["summary", "topic", "body", "sources"]);
		const refused = await api(owner, "POST", `/${id}/publish`);
		assert.equal(refused.status, 400, JSON.stringify(refused.body));
		assert.match(refused.body.error.message, /summary, topic, body, sources/);
	});
});

describe("published", () => {
	test("it has a page, its place in the list and the sitemap, and its draft link stops", async () => {
		const draft = await create(owner, { ...COMPLETE, title: "On the site" });
		const live = (await api(owner, "POST", `/${draft.id}/publish`)).body;
		assert.match(live.url, /\/articles\/on-the-site$/);
		assert.equal(live.previewUrl, null);
		assert.equal(await catchNotFound(openDraft(tokenOf(draft))), true);
		assert.match(await sitemap(), /\/articles\/on-the-site</);

		const page = html(await openArticle("on-the-site"));
		for (const text of ["Positive", "for patients", "Example Hospital", "<blockquote>", "Why it matters"]) assert.ok(page.includes(text), text);
		assert.match(page, /"@type":"NewsArticle"/);
		assert.match(page, /"citation":\[\{"@type":"CreativeWork","name":"Example Hospital"/);
		assert.match(html(await open(m.listPage, {})), /On the site/);
		const metadata = await anonymous(() => m.articleMeta({ params: Promise.resolve({ slug: owner.slug, article: "on-the-site" }) }));
		assert.equal(metadata.title.absolute, "On the site");
		assert.equal(metadata.openGraph.type, "article");
	});

	test("its text can't run scripts, in its body or its structured data", async () => {
		const title = "</script><script>alert(1)</script>";
		const { slug } = await publish(owner, {
			...COMPLETE,
			title,
			body: "Hello <script>alert(2)</script><img src=x onerror=alert(3)> [link](javascript:alert(4))",
		});
		const page = html(await openArticle(slug));
		assert.doesNotMatch(page, /<script>alert|onerror=|href="javascript:/);
	});

	test("addresses that aren't web pages or images are refused", async () => {
		for (const fields of [
			{ sources: [{ name: "Bad", url: "javascript:alert(1)" }] },
			{ imageUrl: "http://example.com/a.png" },
			{ imageUrl: "javascript:alert(1)" },
			{ slug: "draft" },
			{ slug: "../p/x" },
			{ verdict: { value: "great", audience: "for all", reason: "Yes." } },
		]) {
			const { status } = await api(owner, "POST", "", { ...COMPLETE, ...fields });
			assert.equal(status, 400, JSON.stringify(fields));
		}
	});

	test("two with the same title get their own addresses, and one asked for twice is refused", async () => {
		const [first, second] = await Promise.all([create(owner, { title: "Same title" }), create(owner, { title: "Same title" })]);
		assert.deepEqual([first.slug, second.slug].sort(), ["same-title", "same-title-2"]);
		assert.equal((await api(owner, "POST", "", { title: "Other", slug: "same-title" })).status, 409);
		assert.equal((await create(owner, { title: "Draft" })).slug, "draft-2");
	});

	test("a change shows at once, keeps its address, and can't take what it needs", async () => {
		const live = await publish(owner, { ...COMPLETE, title: "To change" });
		const changed = await api(owner, "PATCH", `/${live.id}`, { title: "Changed", verdict: null });
		assert.equal(changed.body.slug, "to-change");
		assert.equal(changed.body.verdict, null);
		assert.ok(changed.body.editedAt);
		assert.match(html(await openArticle("to-change")), /Changed/);
		assert.equal((await api(owner, "PATCH", `/${live.id}`, { slug: "new-address" })).status, 409);
		assert.equal((await api(owner, "PATCH", `/${live.id}`, { sources: [] })).status, 400);
	});

	test("taken off, links to it lead to the others, and it comes back at the same address and date", async () => {
		const live = await publish(owner, { ...COMPLETE, title: "Off and on" });
		await api(owner, "POST", `/${live.id}/unpublish`);
		assert.match(await catchRedirect(openArticle("off-and-on")), /\/articles$/);
		const again = (await api(owner, "POST", `/${live.id}/publish`)).body;
		assert.deepEqual([again.slug, again.publishedAt], ["off-and-on", live.publishedAt]);
	});

	test("deleted, it's gone everywhere, and its address is free", async () => {
		const live = await publish(owner, { ...COMPLETE, title: "To delete" });
		assert.equal((await api(owner, "DELETE", `/${live.id}`)).status, 200);
		assert.equal((await api(owner, "GET", `/${live.id}`)).status, 404);
		assert.match(await catchRedirect(openArticle("to-delete")), /\/articles$/);
		assert.equal((await create(owner, { title: "To delete" })).slug, "to-delete");
	});
});

describe("who can", () => {
	test("another account can't read or change one", async () => {
		const live = await publish(owner, { ...COMPLETE, title: "Mine" });
		for (const [method, path, body] of [
			["GET", ""],
			["PATCH", "", { title: "Theirs" }],
			["POST", "/publish"],
			["POST", "/unpublish"],
			["DELETE", ""],
		]) {
			assert.equal((await api(stranger, method, `/${live.id}${path}`, body)).status, 404, `${method} ${path}`);
		}
		assert.deepEqual((await api(stranger, "GET", "")).body.articles, []);
		assert.equal((await api(stranger, "GET", `?newsletter=${owner.newsletterId}`)).status, 404);
		assert.equal((await api(owner, "GET", `/${live.id}`)).body.title, "Mine");
	});

	test("a member of the team writes drafts, and an admin publishes them", async () => {
		const member = await signIn("mia@example.com");
		const fields = { newsletterId: owner.newsletterId, name: "Mia", email: "mia@example.com", role: "member" };
		assert.equal((await as(owner, () => m.team.inviteTeamMember(null, form(fields)))).ok, true);
		const token = /\/join\/([A-Za-z0-9_-]{43})/.exec(platformEmails.findLast(({ to }) => to.includes("mia@example.com")).text)[1];
		await as(member, () => catchRedirect(m.join.joinTeam(null, form({ token }))));
		member.key = await createKey(member);

		const draft = await create(member, { ...COMPLETE, title: "By a member" });
		assert.equal((await api(member, "PATCH", `/${draft.id}`, { topic: "Science" })).body.topic, "Science");
		assert.equal((await api(member, "POST", `/${draft.id}/publish`)).status, 403);
		assert.equal((await api(member, "DELETE", `/${draft.id}`)).status, 403);
		assert.equal((await api(owner, "POST", `/${draft.id}/publish`)).status, 200);
		assert.equal((await api(member, "PATCH", `/${draft.id}`, { topic: "Other" })).status, 403);
	});

	test("the page of articles shows the newest nine's pictures, and each one's verdict when it has one", async () => {
		const verdict = (audience) => ({ value: "negative", audience, reason: "It costs more." });
		for (let count = 10; count > 0; count -= 1) {
			await publish(owner, {
				...COMPLETE,
				title: `Pictured ${count}`,
				imageUrl: `https://images.example.com/pictured-${count}-.jpg`,
				verdict: count === 2 ? undefined : verdict(`for reader ${count}.`),
			});
		}
		const page = html(await open(m.listPage, {}));
		for (let count = 1; count <= 10; count += 1) {
			assert.equal(page.includes(`pictured-${count}-.jpg`), count < 10, `picture ${count}`);
			assert.equal(page.includes(`for reader ${count}.`), count !== 2, `verdict ${count}`);
		}
		assert.ok(!page.includes("It costs more."));
	});

	test("the dashboard lists, publishes and deletes them", async () => {
		const { id } = await create(owner, { ...COMPLETE, title: "From the dashboard" });
		assert.ok(await as(owner, () => m.dashboardPage({ searchParams: Promise.resolve({}) })));
		assert.equal((await as(owner, () => m.dashboard.publishArticle(id))).ok, true);
		assert.equal((await as(owner, () => m.dashboard.unpublishArticle(id))).ok, true);
		assert.ok((await as(stranger, () => m.dashboard.deleteArticle(id))).error);
		assert.equal((await as(owner, () => m.dashboard.deleteArticle(id))).ok, true);
		assert.equal((await api(owner, "GET", `/${id}`)).status, 404);
	});
});

test("on its own domain, both names lead to the same pages, and the language picks the one shown", async () => {
	await m.Newsletter.updateOne({ accountId: owner.accountId, _id: owner.newsletterId }, { $set: { archiveHost: HOST } });
	const token = createArticleToken(owner.newsletterId);
	for (const [path, target] of [
		["/articles", "/articles"],
		["/articulos/", "/articles"],
		["/articulos/on-the-site", "/articles/on-the-site"],
		[`/articulos/draft/${token}`, `/articles/draft/${token}`],
	]) {
		const response = await visit(path);
		assert.equal(new URL(response.headers.get("x-middleware-rewrite")).pathname.replace(/\/$/, ""), `/archive/${owner.slug}${target}`, path);
	}
	assert.equal((await visit("/articulos/a/b")).status, 404);
	const urls = (language) => m.hosts.getArchiveUrls({ slug: owner.slug, archiveHost: HOST, language }).absoluteArticle("one");
	assert.equal(urls("es"), `https://${HOST}/articulos/one`);
	assert.equal(urls("en"), `https://${HOST}/articles/one`);
});

describe("short links", () => {
	const short = async (code) => (await import("../app/archive/[slug]/s/[code]/route.js")).GET(new Request("http://localhost:3000"), { params: Promise.resolve({ slug: owner.slug, code }) });

	test("a published article's link leads to it, and keeps working once changed", async () => {
		const article = await publish();
		const first = await api(owner, "POST", `/${article.id}/short-link`, {});
		assert.equal(first.status, 200, JSON.stringify(first.body));
		const second = await api(owner, "POST", `/${article.id}/short-link`, { code: "scans" });
		assert.match(second.body.url, /\/s\/scans$/);
		for (const { code } of [first.body, second.body]) {
			const response = await anonymous(() => short(code));
			assert.equal(response.status, 307, code);
			assert.ok(response.headers.get("location").endsWith(`/${article.slug}`));
		}
		await api(owner, "POST", `/${article.id}/unpublish`);
		assert.equal((await anonymous(() => short("scans"))).status, 404);
	});

	test("another account can't make one for it, and a draft has none", async () => {
		const article = await publish();
		assert.equal((await api(stranger, "POST", `/${article.id}/short-link`, {})).status, 404);
		const draft = await create();
		assert.equal((await api(owner, "POST", `/${draft.id}/short-link`, {})).status, 409);
		assert.equal((await api(owner, "POST", `/${article.id}/short-link`, { code: "Not A Code" })).status, 400);
	});

	test("the newsletter's host answers /s/", async () => {
		const response = await visit("/s/scans");
		assert.ok(response.headers.get("x-middleware-rewrite") || response.status === 404);
	});
});
