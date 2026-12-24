// What the check before a send concludes (lib/send-check.js). Each returns the problem in plain words, or null.

// The signing keys rotate at QStash: a job signed with its current key gets in when that key is either of ours.
export function getQueueProblem({ status, keys }, env = process.env) {
	if (status === 401 || status === 403) return "QStash refuses QSTASH_TOKEN. Copy it again from the Upstash console, then redeploy.";
	if (status !== 200 || !keys?.current) return `QStash didn't answer as expected (${status}).`;
	const isKnown = [env.QSTASH_CURRENT_SIGNING_KEY, env.QSTASH_NEXT_SIGNING_KEY].includes(keys.current);
	return isKnown ? null : "QStash's signing keys changed, so its jobs would be refused. Copy both again from the Upstash console, then redeploy.";
}

export function getSesProblem(account) {
	if (account.error) return `Amazon SES refuses the app: ${account.error}`;
	if (account.enforcementStatus === "SHUTDOWN" || !account.sendingEnabled) return "Amazon SES has paused sending. Its console says why.";
	if (!account.productionAccess) return "Amazon SES is in its sandbox, so it only sends to verified addresses.";
	if (account.max24HourSend > 0 && account.sentLast24Hours >= account.max24HourSend) return "Amazon SES's limit for 24 hours is used up.";
	return null;
}

// checks: [{ name, problem }]. The good news goes out too, so an email that doesn't come is a sign by itself.
export function describeSendCheck(checks, appUrl) {
	const failed = checks.filter(({ problem }) => problem);
	const lines = checks.map(({ name, problem }) => (problem ? `✗ ${name}: ${problem}` : `✓ ${name}`));
	const isReady = failed.length === 0;
	const subject = isReady ? "[MailCheap] Ready to send" : `[MailCheap] Action needed: fix ${failed.map(({ name }) => name).join(", ")} before you send`;
	const lead = isReady ? "Everything a newsletter needs to go out works." : "A newsletter can't go out as it should until this is fixed:";
	return { subject, text: [lead, "", ...lines, "", appUrl].join("\n") };
}
