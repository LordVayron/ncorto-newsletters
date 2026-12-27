import { notFound } from "next/navigation";
import PageArticle from "@/components/PageArticle";
import { getDraftArticle } from "@/lib/archive-articles";
import { getArchiveNewsletter } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";

export const dynamic = "force-dynamic";
export const metadata = { title: "Draft", robots: { index: false, follow: false }, referrer: "no-referrer" };

// A draft as its page will look, for whoever has its link (lib/article-preview.js).
export default async function DraftArticlePage({ params }) {
	const { slug, token } = await params;
	const newsletter = await getArchiveNewsletter(slug);
	const article = newsletter && (await getDraftArticle(newsletter, token));
	if (!article) notFound();
	return (
		<div className="pb-24">
			<PageArticle article={article} newsletter={newsletter} urls={getArchiveUrls(newsletter)} />
		</div>
	);
}
