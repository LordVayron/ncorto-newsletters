import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { describeSendCheck, getQueueProblem, getSesProblem } from "../lib/send-check-rules.js";
import { activate, addVerifiedDomain, mockService, platformEmails, signIn, startTestApp, withEnv } from "./helpers/app.mjs";
import { state } from "./stubs/ses.mjs";

const CRON_SECRET = "test-cron-secret-0123456789abcdef";
const KEYS = { QSTASH_CURRENT_SIGNING_KEY: "sig-current", QSTASH_NEXT_SIGNING_KEY: "sig-next" };
const SES = { productionAccess: true, sendingEnabled: true, enforcementStatus: "HEALTHY", max24HourSend: 50_000, sentLast24Hours: 0 };

test("QStash is ready while its token works and it signs with a key the server knows", () => {
	assert.equal(getQueueProblem({ status: 200, keys: { current: "sig-current", next: "sig-next" } }, KEYS), null);
	assert.equal(getQueueProblem({ status: 200, keys: { current: "sig-next", next: "sig-new" } }, KEYS), null, "rotated once");
	assert.match(getQueueProblem({ status: 200, keys: { current: "sig-new", next: "sig-newer" } }, KEYS), /signing keys changed/);
	assert.match(getQueueProblem({ status: 401 }, KEYS), /refuses QSTASH_TOKEN/);
	assert.match(getQueueProblem({ status: 500 }, KEYS), /didn't answer as expected \(500\)/);
});

test("SES is ready out of its sandbox, with sending on and room in its limit", () => {
	assert.equal(getSesProblem(SES), null);
	assert.match(getSesProblem({ error: "The security token is invalid" }), /security token is invalid/);
	assert.match(getSesProblem({ ...SES, sendingEnabled: false }), /paused sending/);
	assert.match(getSesProblem({ ...SES, enforcementStatus: "SHUTDOWN" }), /paused sending/);
	assert.match(getSesProblem({ ...SES, productionAccess: false }), /sandbox/);
	assert.match(getSesProblem({ ...SES, sentLast24Hours: 50_000 }), /used up/);
});

test("the email names what to fix in its subject, and says so when nothing needs it", () => {
	assert.equal(describeSendCheck([{ name: "QStash", problem: null }], "https://app.example.com").subject, "[MailCheap] Ready to send");
	const { subject, text } = describeSendCheck([{ name: "Database", problem: null }, { name: "QStash", problem: "Broken." }], "https://app.example.com");
	assert.equal(subject, "[MailCheap] Action needed: fix QStash before you send");
	assert.match(text, /✓ Database\n✗ QStash: Broken\./);
});

describe("the cron", () => {
	let app;
	let route;
	let queue;

	function call(secret = CRON_SECRET) {
		return route.GET(new Request("http://localhost:3000/api/cron/send-check", { headers: { authorization: `Bearer ${secret}` } }));
	}

	before(async () => {
		app = await startTestApp({ MAILCHEAP_CLOUD: "", CRON_SECRET, SHARED_DOMAIN: "", ALLOWED_EMAILS: "owner@example.com", EMAIL_PROVIDER: "ses", EMAIL_FROM: "hello@example.com", ...KEYS });
		mockService("https://qstash.upstash.io/v2/keys", (_url, init) => queue(init));
		route = await import("../app/api/cron/send-check/route.js");
		const user = await signIn("owner@example.com");
		await activate(user);
		await addVerifiedDomain(user, "mail.example.com");
		const Newsletter = (await import("../models/Newsletter.js")).default;
		await Newsletter.deleteMany({ accountId: user.accountId });
		await Newsletter.create({ accountId: user.accountId, name: "Test news", slug: "test-news", fromName: "Test", fromEmail: "hi@mail.example.com" });
	});

	beforeEach(() => {
		platformEmails.length = 0;
		queue = () => ({ current: "sig-current", next: "sig-next" });
	});

	after(() => app?.stop());

	test("needs the secret", async () => {
		assert.equal((await call("wrong")).status, 401);
		assert.equal(platformEmails.length, 0);
	});

	test("emails only the admins, and says it's ready", async () => {
		const result = await (await call()).json();
		assert.deepEqual(result.checks.filter(({ problem }) => problem), []);
		assert.equal(result.ready, true);
		assert.deepEqual(platformEmails.map(({ to, subject }) => ({ to, subject })), [{ to: ["admin@example.com"], subject: "[MailCheap] Ready to send" }]);
	});

	test("a refused token is told, never its value", async () => {
		let sentToken;
		queue = (init) => {
			sentToken = init.headers.Authorization;
			return new Response("{}", { status: 401 });
		};
		const result = await (await call()).json();
		assert.equal(sentToken, "Bearer qstash-test");
		assert.equal(result.ready, false);
		assert.match(platformEmails[0].subject, /fix QStash before you send/);
		assert.equal(JSON.stringify([result, platformEmails]).includes("qstash-test"), false);
	});

	test("missing keys and a check that throws don't keep the email from going out", async (t) => {
		t.mock.method(console, "error", () => {});
		await withEnv({ QSTASH_TOKEN: "" }, call);
		assert.match(platformEmails[0].text, /QSTASH_TOKEN missing on the server/);
		queue = () => Promise.reject(new Error("socket hang up"));
		await call();
		assert.match(platformEmails[1].text, /✗ QStash: It didn't answer/);
		assert.match(platformEmails[1].text, /✓ Database/);
	});

	test("a domain its provider no longer has is told", async () => {
		state.identities.delete("mail.example.com");
		await call();
		assert.match(platformEmails[0].subject, /fix Domains before you send/);
		assert.match(platformEmails[0].text, /mail\.example\.com isn't verified at Amazon SES/);
	});
});
