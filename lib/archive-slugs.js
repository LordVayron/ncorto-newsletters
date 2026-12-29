import "server-only";
import { getIssueSlug } from "@/lib/issue-slug";
import { goesOnWeb } from "@/lib/publish-to";
import Campaign from "@/models/Campaign";

// Slugs are unique across accounts (/p/<slug> on the app's domain), so the check looks at every account, and at the
// addresses issues had before (formerSlugs), whose links still lead to them.
export async function isArchiveSlugTaken(slug, { exceptId } = {}) {
	const filter = { ...bySlug(slug), ...(exceptId && { _id: { $ne: exceptId } }) };
	return Boolean(await Campaign.exists(filter).setOptions({ crossAccount: true }));
}

// The issue at an address, its own or one it had before. In an $and, since WEB_FILTER, spread beside it, has its own $or.
export function bySlug(slug) {
	return { $and: [{ $or: [{ archiveSlug: slug }, { formerSlugs: slug }] }] };
}

export async function uniqueArchiveSlug(base) {
	for (let suffix = 1; suffix < 100; suffix += 1) {
		const slug = suffix === 1 ? base : `${base}-${suffix}`;
		if (!(await isArchiveSlugTaken(slug))) return slug;
	}
	return `${base}-${Date.now()}`;
}

// Unless the API set one, the slug comes from the subject as it is when the issue goes out, so the
// /p/ page exists before the first email links to it. Email-only issues have no page.
export async function assignArchiveSlug({ campaign, newsletter }) {
	if (!newsletter.archiveEnabled || campaign.archiveSlug || !goesOnWeb(campaign)) return;
	await Campaign.updateOne(
		{ accountId: campaign.accountId, _id: campaign._id },
		{ $set: { archiveSlug: await uniqueArchiveSlug(getIssueSlug(campaign.subject)) } }
	);
}
