import { getArchiveNewsletter, listArchiveIssues } from "@/lib/archive-data";
import { FEED_ISSUES, buildFeed } from "@/lib/archive-feed";

export async function GET(_request, { params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) return new Response("Not found", { status: 404 });

	const issues = await listArchiveIssues(newsletter, { limit: FEED_ISSUES });
	return new Response(buildFeed(newsletter, issues), {
		headers: {
			"Content-Type": "application/rss+xml; charset=utf-8",
			"Cache-Control": "public, s-maxage=600",
		},
	});
}
