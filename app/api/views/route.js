import { connectDb } from "@/lib/db";
import { countHomeView, countPageView } from "@/lib/page-views";
import { WEB_FILTER } from "@/lib/publish-to";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import { isObjectIdString } from "@/lib/validation";
import { VISIT_SOURCE_KEYS } from "@/lib/visit-sources";
import Campaign from "@/models/Campaign";
import Newsletter from "@/models/Newsletter";

const BOT_PATTERN = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|curl|wget|python|axios|go-http/i;
const MAX_BODY_LENGTH = 1_000;
// A visitor's views, theirs of one page, and one page's: a script adds a few views a day to a page from an address, as
// the readers of a household or an office would, and no flood from many addresses outgrows the limit on the page.
const VIEWS_PER_VISITOR = { name: "views", limit: 30, window: "10 m" };
const VIEWS_PER_PAGE_VISITOR = { name: "page-views-visitor", limit: 3, window: "1 d" };
const VIEWS_PER_PAGE = { name: "page-views", limit: 10_000, window: "1 h" };

function noContent() {
	return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

// Archive pages send one beacon per page per browser and day, { id } for an issue's and { home } for a newsletter's home
// page, with the source of the visit (lib/visit-sources.js); this only counts the ones from people, in the hour they come in, for the report's and the overview's charts, and
// in the issue's total. Only an issue on the website, or a website that's on, can be counted, whatever its account. The
// answer is the same whatever happened.
export async function POST(request) {
	const userAgent = request.headers.get("user-agent") ?? "";
	if (!userAgent || BOT_PATTERN.test(userAgent)) return noContent();
	if (!request.headers.get("content-type")?.startsWith("application/json")) return noContent();
	const text = await request.text();
	if (text.length > MAX_BODY_LENGTH) return noContent();
	const { id, isHome, source } = readPage(text);
	if (!isObjectIdString(id)) return noContent();
	const ip = getClientIp(request.headers);
	if (await isRateLimited({ ...VIEWS_PER_VISITOR, key: ip })) return noContent();
	if (await isRateLimited({ ...VIEWS_PER_PAGE_VISITOR, key: `${ip}:${id}` })) return noContent();
	if (await isRateLimited({ ...VIEWS_PER_PAGE, key: id })) return noContent();

	await connectDb();
	if (isHome) {
		const newsletter = await Newsletter.findOne({ _id: id, archiveEnabled: true })
			.setOptions({ crossAccount: true })
			.select({ accountId: 1 })
			.lean();
		if (newsletter) await countHomeView(newsletter, { source });
		return noContent();
	}
	const campaign = await Campaign.findOneAndUpdate(
		{ _id: id, archiveSlug: { $type: "string" }, ...WEB_FILTER },
		{ $inc: { webViews: 1 } },
		{ projection: { accountId: 1 } }
	)
		.setOptions({ crossAccount: true })
		.lean();
	if (campaign) await countPageView(campaign, { source });
	return noContent();
}

function readPage(text) {
	try {
		const { id, home, source: given } = JSON.parse(text) ?? {};
		// It names a field of the view's hour: only a source of the list gets there.
		const source = VISIT_SOURCE_KEYS.includes(given) ? given : null;
		return id === undefined ? { id: home, isHome: true, source } : { id, isHome: false, source };
	} catch {
		return { id: null, isHome: false, source: null };
	}
}
