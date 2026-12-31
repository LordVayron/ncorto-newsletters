import Link from "next/link";
import { ArrowUpRight, Newspaper } from "lucide-react";
import BadgeStatus from "@/components/BadgeStatus";
import ButtonShareArticle from "@/components/ButtonShareArticle";
import ButtonsArticle from "@/components/ButtonsArticle";
import HeaderPage from "@/components/HeaderPage";
import LinkHelp from "@/components/LinkHelp";
import StateEmpty from "@/components/StateEmpty";
import { Button } from "@/components/ui/button";
import { runAction } from "@/lib/actions/run-action";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { formatDate, formatNumber } from "@/lib/format";
import { getArticleViews } from "@/lib/page-views";
import { getSelectedNewsletter } from "@/lib/selected-newsletter";
import { getShareLook } from "@/lib/share-look";
import { findShortCode } from "@/lib/short-links";
import { hasRole } from "@/lib/team-rules";

export const metadata = { title: "Articles" };

// The open newsletter's articles and drafts. They're written from an AI assistant or the API; here they're read,
// published and taken down.
export default async function ArticlesPage({ searchParams }) {
	const { user, account, selected, role } = await getSelectedNewsletter();
	const { cursor } = await searchParams;
	const input = { newsletter: String(selected?._id), ...(typeof cursor === "string" && { cursor }) };
	const { articles, nextCursor } = selected
		? await runAction("list_articles", { account, user, input, via: "dashboard" })
		: { articles: [], nextCursor: null };
	const views = selected
		? await getArticleViews({ accountId: account._id, newsletterId: selected._id, articleIds: articles.map(({ id }) => id) })
		: new Map();
	const shares = new Map(
		await Promise.all(
			articles
				.filter(({ status, url }) => status === "published" && url)
				.map(async ({ id, title, url, imageUrl }) => {
					const code = await findShortCode(account, { articleId: id });
					const link = code ? { code, url: getArchiveUrls(selected).short(code) } : null;
					return [id, { title, name: selected.name, imageUrl: imageUrl || null, pageUrl: url, link, look: getShareLook(selected) }];
				})
		)
	);

	return (
		<>
			<HeaderPage title="Articles" />
			{articles.length === 0 ? (
				<StateEmpty icon={Newspaper} title="No articles yet">
					<p className="max-w-sm text-sm text-pretty text-muted-foreground">
						Ask your AI assistant to write one: its draft waits here until you publish it. <LinkHelp article="website" section="articles" />
					</p>
				</StateEmpty>
			) : (
				<ul className="overflow-hidden rounded-xl bg-card shadow-border animate-enter">
					{articles.map((article) => (
						<RowArticle key={article.id} article={article} share={shares.get(article.id)} views={views.get(article.id) ?? 0} canPublish={hasRole(role, "admin")} />
					))}
				</ul>
			)}
			{nextCursor && (
				<Button asChild variant="outline" size="sm" className="mt-4">
					<Link href={`/articles?cursor=${encodeURIComponent(nextCursor)}`}>Older articles</Link>
				</Button>
			)}
		</>
	);
}

function RowArticle({ article, share, views, canPublish }) {
	const { id, title, topic, status, missing, url, previewUrl, publishedAt, createdAt } = article;
	const isPublished = status === "published";
	const href = url ?? previewUrl;
	const visits = isPublished && `${formatNumber(views)} ${views === 1 ? "visit" : "visits"}`;
	const details = [topic, formatDate(publishedAt ?? createdAt), visits, missing.length > 0 && `Needs ${missing.join(", ")}`].filter(Boolean);
	return (
		<li className="flex flex-col gap-3 border-border/60 p-4 not-first:border-t sm:flex-row sm:items-center">
			<div className="min-w-0 flex-1">
				<p className="font-medium text-pretty">{title}</p>
				<p className="text-sm text-muted-foreground tabular-nums">{details.join(" · ")}</p>
			</div>
			<div className="flex items-center gap-2">
				<BadgeStatus status={isPublished ? "active" : "off"} label={isPublished ? "Published" : "Draft"} />
				{href && (
					<Button asChild variant="outline" size="sm">
						<a href={href} target="_blank" rel="noreferrer">
							{isPublished ? "View" : "Preview"}
							<ArrowUpRight data-icon="inline-end" />
						</a>
					</Button>
				)}
				{share && <ButtonShareArticle id={id} share={share} canLink={canPublish} />}
				{canPublish && <ButtonsArticle id={id} title={title} isPublished={isPublished} missing={missing} />}
			</div>
		</li>
	);
}
