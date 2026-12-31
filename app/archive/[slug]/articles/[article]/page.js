import { notFound, redirect } from "next/navigation";
import PageArticle from "@/components/PageArticle";
import ScriptJsonLd from "@/components/ScriptJsonLd";
import SectionSubscribe from "@/components/SectionSubscribe";
import TrackView from "@/components/TrackView";
import { getWebArticle, listWebArticles } from "@/lib/archive-articles";
import { loadArchiveAuthor } from "@/lib/archive-author";
import { getArchiveNewsletter, toSubscribePitch, withIndexing } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { getArticleSeo } from "@/lib/archive-seo";

// A day: what changes the website refreshes its pages right away (revalidateArchive).
export const revalidate = 86400;

export function generateStaticParams() {
	return [];
}

async function getArticlePage(params) {
	const { slug, article: articleSlug } = await params;
	const newsletter = await getArchiveNewsletter(slug);
	if (!newsletter) return null;
	return { newsletter, article: await getWebArticle(newsletter, articleSlug) };
}

export async function generateMetadata({ params }) {
	const page = await getArticlePage(params);
	if (!page?.article) return {};
	return getArticleSeo(await withIndexing(page.newsletter), page.article, undefined, await loadArchiveAuthor(page.newsletter)).metadata;
}

export default async function ArticlePage({ params }) {
	const page = await getArticlePage(params);
	if (!page) notFound();
	const { newsletter, article } = page;
	const urls = getArchiveUrls(newsletter);
	// One taken off the website, or a mistyped address: emails may still link to it. Without any article, that page leads home.
	if (!article) redirect(urls.articles);
	const [more, author] = await Promise.all([listWebArticles(newsletter, { limit: 4, excludeId: article._id }), loadArchiveAuthor(newsletter)]);

	return (
		<>
			<ScriptJsonLd data={getArticleSeo(newsletter, article, undefined, author).jsonLd} />
			<PageArticle article={article} newsletter={newsletter} urls={urls} more={more} />
			<SectionSubscribe newsletter={toSubscribePitch(newsletter)} />
			<TrackView articleId={article._id.toString()} />
		</>
	);
}
