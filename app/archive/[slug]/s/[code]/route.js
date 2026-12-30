import { scoped } from "@/lib/account-scope";
import { getArchiveNewsletter, getIssuePageUrl } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { SHORT_CODE_PATTERN } from "@/lib/short-link-rules";
import Article from "@/models/Article";
import Campaign from "@/models/Campaign";
import ShortLink from "@/models/ShortLink";

// Served as /s/<code> on the newsletter's own domain (see proxy.js). Link previews follow the redirect, so a short
// link shows its page's own card.
export async function GET(_request, { params }) {
	const { slug, code } = await params;
	const url = await findDestination(slug, code);
	if (!url) return new Response("Not found", { status: 404 });
	// Not permanent: a page's address can change. Cached, so a shared link doesn't wake the server on each visit.
	return new Response(null, { status: 307, headers: { Location: url, "Cache-Control": "public, s-maxage=86400" } });
}

async function findDestination(slug, code) {
	const newsletter = SHORT_CODE_PATTERN.test(code) ? await getArchiveNewsletter(slug) : null;
	if (!newsletter) return null;
	const own = newsletter.accountId;
	const link = await ShortLink.findOne(scoped(own, { newsletterId: newsletter._id, code })).lean();
	if (!link) return null;
	if (link.campaignId) {
		const campaign = await Campaign.findOne(scoped(own, { _id: link.campaignId, newsletterId: newsletter._id })).lean();
		return campaign && getIssuePageUrl({ campaign, newsletter: { ...newsletter, archiveEnabled: true } });
	}
	const article = await Article.findOne(scoped(own, { _id: link.articleId, newsletterId: newsletter._id, status: "published", deletedAt: null }))
		.select({ slug: 1 })
		.lean();
	return article && getArchiveUrls(newsletter).absoluteArticle(article.slug);
}
