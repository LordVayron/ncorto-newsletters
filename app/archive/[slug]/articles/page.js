import { notFound, redirect } from "next/navigation";
import CardArticle, { LineArticle } from "@/components/CardArticle";
import ImageArticle from "@/components/ImageArticle";
import { LineVerdict } from "@/components/MarkerVerdict";
import { RowArticles } from "@/components/PageArticle";
import ScriptJsonLd from "@/components/ScriptJsonLd";
import SectionSubscribe from "@/components/SectionSubscribe";
import { listWebArticles } from "@/lib/archive-articles";
import { getArchiveNewsletter, toSubscribePitch, withIndexing } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { getArticlesSeo } from "@/lib/archive-seo";
import { getTexts, readLanguage } from "@/lib/languages";
import { cn } from "@/lib/utils";

// A day: what changes the website refreshes its pages right away (revalidateArchive).
export const revalidate = 86400;

export function generateStaticParams() {
	return [];
}

export async function generateMetadata({ params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) return {};
	const [indexed, articles] = await Promise.all([withIndexing(newsletter), listWebArticles(newsletter)]);
	return getArticlesSeo(indexed, articles).metadata;
}

// The newest article leads, with the next ones on both sides of it, like a front page. The rest go under them.
function layOut([lead, ...rest]) {
	const sides = { right: [rest[0], rest[2]].filter(Boolean), left: [rest[1], rest[3]].filter(Boolean) };
	return { lead, ...sides, below: rest.slice(4) };
}

export default async function ArticlesPage({ params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) notFound();
	const urls = getArchiveUrls(newsletter);
	const articles = await listWebArticles(newsletter);
	if (articles.length === 0) redirect(urls.index);

	const { language } = newsletter;
	const title = getTexts(language).articles;
	const middle = Math.floor(title.length / 2);
	const { lead, left, right, below } = layOut(articles);

	return (
		<>
			<ScriptJsonLd data={getArticlesSeo(newsletter, articles).jsonLd} />
			<div className="mx-auto max-w-[1280px] px-[18px]">
				<h1 className="pt-1 pb-9 text-center font-theme-heading text-[clamp(4.25rem,11.6vw,9.25rem)] leading-[0.9] tracking-[-0.03em] max-md:pb-6">
					{readLanguage(language) === "ar" || readLanguage(language) === "fa" ? (
						title
					) : (
						<>
							{title.slice(0, middle)}
							<span className="text-article-accent italic">{title[middle]}</span>
							{title.slice(middle + 1)}
						</>
					)}
				</h1>
				<div className="flex items-center justify-between gap-6 border-y border-foreground py-[9px] text-sm">
					<span className="shrink-0 first-letter:uppercase">
						{new Date(lead.publishedAt).toLocaleDateString(readLanguage(language), { weekday: "long", day: "numeric", month: "long" })}
					</span>
					<span className="min-w-0 truncate max-md:hidden">{newsletter.description}</span>
					<span className="shrink-0">{newsletter.name}</span>
				</div>
				<div
					className={cn(
						"grid gap-x-[26px] gap-y-8 pt-7",
						left.length > 0
							? "lg:grid-cols-[minmax(0,277fr)_minmax(0,638fr)_minmax(0,277fr)]"
							: right.length > 0
								? "lg:grid-cols-[minmax(0,2.3fr)_minmax(0,1fr)]"
								: "lg:mx-auto lg:max-w-[860px]"
					)}
				>
					<a href={urls.article(lead.slug)} className={cn("group block text-center outline-none", left.length > 0 && "lg:order-2")}>
						<h2 className="font-theme-heading text-[clamp(2.5rem,4.6vw,3.75rem)] leading-none text-balance transition-colors duration-150 group-hover:text-article-accent group-focus-visible:text-article-accent">
							{lead.title}
						</h2>
						{lead.imageUrl && <ImageArticle article={lead} sizes="(min-width: 1024px) 860px, 100vw" isEager className="mt-4 aspect-[16/9]" />}
						<p className="mt-5 text-lg leading-normal text-pretty">{lead.summary}</p>
						{lead.verdict?.value && <LineVerdict verdict={lead.verdict} language={language} isLead className="mt-5" />}
						<LineArticle article={lead} language={language} className="mt-4 text-lg" />
					</a>
					{right.length > 0 && <ColumnArticles articles={right} urls={urls} language={language} className={cn(left.length > 0 && "lg:order-3")} />}
					{left.length > 0 && <ColumnArticles articles={left} urls={urls} language={language} className="lg:order-1" />}
				</div>
				{below.length > 0 && (
					<section className="mt-12 border-t-3 border-double border-foreground pt-[26px]">
						<RowArticles articles={below} urls={urls} language={language} pictures={4} hasVerdict />
					</section>
				)}
			</div>
			<SectionSubscribe newsletter={toSubscribePitch(newsletter)} />
		</>
	);
}

function ColumnArticles({ articles, urls, language, className }) {
	return (
		<ol className={cn("divide-y divide-border", className)}>
			{articles.map((article) => (
				<li key={String(article._id)} className="py-5 first:pt-0">
					<CardArticle article={article} href={urls.article(article.slug)} language={language} hasImage hasVerdict />
				</li>
			))}
		</ol>
	);
}
