import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import { catchNotFound, catchRedirect, startTestApp } from "./helpers/app.mjs";

// Links to pages a website doesn't have, from search engines and the platform its newsletter came from, lead to its home
// page (proxy.js, app/archive/[slug]/p/[post]/page.js).

const HOST = "www.dead-links.dev";
let app;
let m;

before(async () => {
	app = await startTestApp({ MAILCHEAP_CLOUD: "" });
	m = {
		proxy: (await import("../proxy.js")).proxy,
		NextRequest: (await import("next/server")).NextRequest,
		issuePage: (await import("../app/archive/[slug]/p/[post]/page.js")).default,
		Newsletter: (await import("../models/Newsletter.js")).default,
		Campaign: (await import("../models/Campaign.js")).default,
	};
	const Account = (await import("../models/Account.js")).default;
	const { _id: accountId } = await Account.create({ ownerId: new mongoose.Types.ObjectId() });
	const newsletter = await m.Newsletter.create({ accountId, name: "Dead links", slug: "dead-links", archiveEnabled: true, archiveHost: HOST, fromEmail: "hello@example.com" });
	await m.Newsletter.create({ accountId, name: "Off", slug: "dead-links-off", archiveEnabled: false, fromEmail: "hello@example.com" });
	const issue = { accountId, newsletterId: newsletter._id };
	await m.Campaign.create({ ...issue, subject: "First", status: "sent", sentAt: new Date(), startedAt: new Date(), archiveSlug: "first-issue" });
	await m.Campaign.create({ ...issue, subject: "Draft", status: "draft", archiveSlug: "a-draft" });
});

after(() => app?.stop());

function visit(path, host = HOST) {
	return m.proxy(new m.NextRequest(`https://${host}${path}`, { headers: { host } }));
}

function openIssue(slug, post) {
	return m.issuePage({ params: Promise.resolve({ slug, post }) });
}

test("the pages other platforms have lead to the home page, on the same host, with their query", async () => {
	for (const [path, location] of [
		["/subscribe", `https://${HOST}/#subscribe`],
		["/subscribe?utm_source=x", `https://${HOST}/?utm_source=x#subscribe`],
		["/archive", `https://${HOST}/`],
		["/tags/", `https://${HOST}/`],
		["/t/events", `https://${HOST}/`],
		["/t/events?next=https://evil.test", `https://${HOST}/?next=https://evil.test`],
	]) {
		const response = await visit(path);
		assert.equal(response.status, 307, path);
		assert.equal(response.headers.get("location"), location, path);
	}
});

test("a forged Host header never leads to another site", async () => {
	const request = new m.NextRequest(`https://${HOST}/tags`, { headers: { host: `${HOST}:80@evil.test` } });
	assert.equal((await m.proxy(request)).headers.get("location"), `https://${HOST}/`);
});

test("any other path stays not found, and so does a host without a newsletter", async () => {
	for (const path of ["/favicon.ico", "/wp-login.php", "/t", "/t/a/b", "/subscribed", "/campaigns"]) assert.equal((await visit(path)).status, 404, path);
	assert.equal((await visit("/subscribe", "www.unknown-host.dev")).status, 404);
});

test("an issue that isn't on the website leads to the home page, and never shows a draft", async () => {
	const home = `https://${HOST}/`;
	assert.equal(await catchRedirect(openIssue("dead-links", "an-old-issue")), home);
	assert.equal(await catchRedirect(openIssue("dead-links", "a-draft")), home);
	assert.equal(await catchNotFound(openIssue("no-such-newsletter", "an-old-issue")), true);
	assert.equal(await catchNotFound(openIssue("dead-links-off", "an-old-issue")), true, "a website that's off has no home page");
});
