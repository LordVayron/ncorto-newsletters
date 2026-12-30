import "server-only";
import { scoped } from "@/lib/account-scope";
import { actionError } from "@/lib/actions/errors";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { MAX_SHORT_CODES, SHORT_CODE_PATTERN, suggestShortCode } from "@/lib/short-link-rules";
import ShortLink from "@/models/ShortLink";

// target: { campaignId } or { articleId }, of the account's own, which the caller has found.
export async function findShortCode(account, target) {
	const link = await ShortLink.findOne(scoped(account, target)).sort({ savedAt: -1 }).select({ code: 1 }).lean();
	return link?.code ?? null;
}

// code: the one asked for. Without it, the one it has, or one made from its title.
export async function saveShortLink({ account, newsletter, target, title, code }) {
	const current = await findShortCode(account, target);
	const output = (saved) => ({ code: saved, url: getArchiveUrls(newsletter).short(saved) });
	if (!code && current) return output(current);
	if (code && !SHORT_CODE_PATTERN.test(code)) {
		throw actionError("validation_failed", "code: lowercase letters, digits and dashes, 40 at most");
	}
	if (code && code === current) return output(current);

	const base = code || suggestShortCode(title);
	for (let suffix = 1; suffix < 100; suffix += 1) {
		const candidate = suffix === 1 ? base : `${base.slice(0, 37)}-${suffix}`;
		if (await claim(account, newsletter, target, candidate)) return output(candidate);
		if (code) throw actionError("conflict", "Another page of this newsletter has that link");
	}
	throw actionError("conflict", "Type the end of the link you want");
}

// Whether the code is now the target's: a new one, or one it had before. The unique index decides between two at once.
async function claim(account, newsletter, target, code) {
	const mine = scoped(account, { newsletterId: newsletter._id, code, ...target });
	const again = await ShortLink.updateOne(mine, { $set: { savedAt: new Date() } });
	if (again.matchedCount > 0) return true;
	if ((await ShortLink.countDocuments(scoped(account, target))) >= MAX_SHORT_CODES) {
		throw actionError("conflict", `A page's link changes ${MAX_SHORT_CODES - 1} times at most`);
	}
	try {
		await ShortLink.create({ accountId: account._id, newsletterId: newsletter._id, code, savedAt: new Date(), ...target });
		return true;
	} catch (error) {
		if (error?.code === 11000) return false;
		throw error;
	}
}
