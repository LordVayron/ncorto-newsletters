import "server-only";
import { toPageViews } from "@/lib/report-stats";
import HomeView from "@/models/HomeView";
import PageView from "@/models/PageView";

const HOUR_MS = 60 * 60 * 1000;

// One more view of a campaign's page (app/api/views), in the hour it came in.
export async function countPageView(campaign, { source = null, at = new Date() } = {}) {
	await PageView.updateOne(
		{ accountId: campaign.accountId, campaignId: campaign._id, hour: startOfHour(at) },
		{ $inc: toViewCounts(source) },
		{ upsert: true }
	);
}

// One more view of a newsletter's home page, in the hour it came in.
export async function countHomeView(newsletter, { source = null, at = new Date() } = {}) {
	await HomeView.updateOne(
		{ accountId: newsletter.accountId, newsletterId: newsletter._id, hour: startOfHour(at) },
		{ $inc: toViewCounts(source) },
		{ upsert: true }
	);
}

// source: a key of lib/visit-sources.js, or null when the browser gave none.
function toViewCounts(source) {
	return source ? { views: 1, [`sources.${source}`]: 1 } : { views: 1 };
}

function startOfHour(date) {
	return new Date(Math.floor(date.getTime() / HOUR_MS) * HOUR_MS);
}

// A campaign's page views for its report, by day in timeZone (lib/report-stats.js toPageViews).
export async function getPageViews(campaign, timeZone, now = new Date()) {
	const rows = await PageView.aggregate([
		{ $match: { accountId: campaign.accountId, campaignId: campaign._id } },
		{ $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$hour", timezone: timeZone } }, views: { $sum: "$views" } } },
	]);
	return toPageViews({ campaign, rows, timeZone, now });
}
