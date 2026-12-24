import "server-only";
import { getAdminAlertEmails, getAppUrl, getMissingQueueKeys, isCloud, isSendingEnabled } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { getDnsProblemMessage } from "@/lib/domain-dns-rules";
import { recheckDomain } from "@/lib/domains";
import { getEmailProvider } from "@/lib/email-provider";
import { sendPlatformEmail } from "@/lib/platform-email";
import { describeSendCheck, getQueueProblem, getSesProblem } from "@/lib/send-check-rules";
import { getEmailDomain, withActiveProvider } from "@/lib/sender-rules";
import { getSesAccount } from "@/lib/ses";
import Domain from "@/models/Domain";
import Newsletter from "@/models/Newsletter";

const QSTASH_URL = "https://qstash.upstash.io";
const CHECK_TIMEOUT_MS = 20_000;

async function checkDatabase() {
	const { connection } = await connectDb();
	await connection.db.admin().ping();
	return null;
}

// Reading the signing keys takes the token and publishes nothing.
async function checkQueue() {
	const missing = getMissingQueueKeys();
	if (missing.length > 0) return `${missing.join(", ")} missing on the server. Add what's missing, then redeploy.`;
	const response = await fetch(`${(process.env.QSTASH_URL || QSTASH_URL).replace(/\/+$/, "")}/v2/keys`, {
		headers: { Authorization: `Bearer ${process.env.QSTASH_TOKEN}` },
		cache: "no-store",
		signal: AbortSignal.timeout(10_000),
	});
	return getQueueProblem({ status: response.status, keys: response.ok ? await response.json() : null });
}

async function checkProvider() {
	if (!isSendingEnabled()) return "Sending is off (SENDING_ENABLED).";
	const provider = getEmailProvider();
	if (!provider.isConfigured()) return `${provider.name}'s keys are missing on the server.`;
	return provider.id === "ses" ? getSesProblem(await getSesAccount({ fresh: true })) : null;
}

// The domains newsletters send from, read again at the provider and in their DNS. MailCheap Cloud's are too many for
// one request, and the hourly cron looks at them.
async function checkDomains() {
	await connectDb();
	const provider = getEmailProvider();
	const newsletters = await Newsletter.find({}).select({ accountId: 1, fromEmail: 1 }).setOptions({ crossAccount: true }).lean();
	const names = [...new Set(newsletters.map(({ fromEmail }) => getEmailDomain(fromEmail)).filter(Boolean))];
	if (names.length === 0) return "No newsletter has a from address yet.";
	const problems = await Promise.all(
		names.map(async (name) => {
			const [found] = await Domain.find({ domain: name }).setOptions({ crossAccount: true }).lean();
			if (!found) return `${name} isn't on the Domains page.`;
			const domain = withActiveProvider(await recheckDomain(found, provider));
			if (domain.verified) return null;
			return getDnsProblemMessage(name, domain.dnsProblems) ?? `${name} isn't verified at ${provider.name}.`;
		})
	);
	return problems.filter(Boolean).join(" ") || null;
}

// One that throws or hangs is a problem of its own, and never keeps the others from being told.
async function run(name, check) {
	let timer;
	const timeout = new Promise((_, reject) => {
		timer = setTimeout(() => reject(new Error("no answer in time")), CHECK_TIMEOUT_MS);
	});
	try {
		return { name, problem: await Promise.race([check(), timeout]) };
	} catch (error) {
		console.error(`[send-check] ${name}:`, error?.message);
		return { name, problem: "It didn't answer. The server's logs say why." };
	} finally {
		clearTimeout(timer);
	}
}

// Emails the admins whether a newsletter could go out now. Straight to email, not through sendAlert, which needs the
// database this checks. An email that fails makes the cron fail, which the host shows.
export async function runSendCheck() {
	const checks = await Promise.all([
		run("Database", checkDatabase),
		run("QStash", checkQueue),
		run("Email provider", checkProvider),
		...(isCloud() ? [] : [run("Domains", checkDomains)]),
	]);
	const { subject, text } = describeSendCheck(checks, getAppUrl());
	const recipients = getAdminAlertEmails();
	await Promise.all(recipients.map((to) => sendPlatformEmail({ to, subject, text })));
	return { ready: checks.every(({ problem }) => !problem), checks, emailed: recipients.length };
}
